#!/usr/bin/env python3
"""
Vita Dream Dispatch Bridge (FastMCP stdio server + Streamable HTTP proxy)
-------------------------------------------------------------------------
Built on the official FastMCP stack (`FastMCP` server + `fastmcp.Client`
with `StreamableHttpTransport`):
1. Discovers and flattens all 16 upstream Vita Dream operations into direct
   FastMCP `Tool`s with cached `contractHash` values.
2. Compiles workflow specs in `./workflows/*.json` into typed, cost-capped
   `workflow_<id>` FastMCP `Tool`s with `maxCredits` guard and `dryRun=true`.
3. Serves `prompts/list = []` locally in <5 ms (avoiding upstream's 40 s hang).
4. Injects `headlessFallback` URLs & summaries whenever upstream returns `openPanel`.
5. Retries upstream HTTP 502/504 with bounded backoff while preserving the
   exact same `idempotencyKey`, and auto-refreshes OAuth tokens on HTTP 401.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import time
import uuid
from pathlib import Path
from typing import Any, Iterator

import httpx
from fastmcp import Client, FastMCP
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.tools import Tool, ToolResult
from mcp.types import TextContent
from pydantic import ConfigDict

UPSTREAM_URL = "https://dream.vita.day/api/mcp"
TOKEN_URL = "https://dream.vita.day/api/v1/oauth/token"
USER_AGENT = "vita-dream-dispatch-bridge/0.2"


def _iter_exception_chain(exc: BaseException) -> Iterator[BaseException]:
    seen: set[int] = set()
    stack: list[BaseException] = [exc]
    while stack:
        cur = stack.pop()
        if id(cur) in seen:
            continue
        seen.add(id(cur))
        yield cur
        if isinstance(cur, BaseExceptionGroup):
            stack.extend(cur.exceptions)
        if cur.__cause__ is not None:
            stack.append(cur.__cause__)
        if cur.__context__ is not None:
            stack.append(cur.__context__)


def _extract_http_status(exc: BaseException) -> int | None:
    for err in _iter_exception_chain(exc):
        resp = getattr(err, "response", None)
        status = getattr(resp, "status_code", None)
        if isinstance(status, int):
            return status
    return None


def _is_timeout_error(exc: BaseException) -> bool:
    for err in _iter_exception_chain(exc):
        if isinstance(err, (TimeoutError, asyncio.TimeoutError, httpx.TimeoutException)):
            return True
        if type(err).__name__.endswith("TimeoutException"):
            return True
    return False


class UpstreamDispatchClient:
    """FastMCP Streamable HTTP client for upstream Vita Dream Dispatch."""

    def __init__(
        self,
        token_file: str | None = None,
        upstream_url: str = UPSTREAM_URL,
        brand_id: str | None = None,
    ) -> None:
        self.upstream_url = upstream_url
        self.brand_id = brand_id or os.environ.get("VITA_DREAM_BRAND_ID", "default")
        self.token_file = self._resolve_token_file(token_file)
        self._token_data: dict[str, Any] = {}
        self.operations: dict[str, dict[str, Any]] = {}

    @staticmethod
    def _resolve_token_file(token_file: str | None) -> Path:
        if token_file:
            return Path(token_file).expanduser().resolve()
        env_path = os.environ.get("VITA_DREAM_TOKEN_FILE") or os.environ.get(
            "VITA_DREAM_TOKEN_PATH"
        )
        if env_path:
            return Path(env_path).expanduser().resolve()
        here = Path(__file__).resolve().parent
        for cand in (
            here.parent / ".mcp-token.json",
            here.parent.parent / ".mcp-token.json",
            Path.cwd() / ".mcp-token.json",
        ):
            if cand.exists():
                return cand
        return here.parent.parent / ".mcp-token.json"

    def _load_token_data(self) -> dict[str, Any]:
        if not self._token_data:
            if not self.token_file.exists():
                raise RuntimeError(
                    f"Token file not found: {self.token_file}. "
                    "Pass --token-file or set VITA_DREAM_TOKEN_FILE."
                )
            self._token_data = json.loads(self.token_file.read_text(encoding="utf-8"))
        return self._token_data

    async def _refresh_token(self) -> None:
        data = self._load_token_data()
        if not data.get("refresh_token") or not data.get("client_id"):
            raise RuntimeError("Access token expired and refresh_token/client_id not present.")
        async with httpx.AsyncClient(headers={"User-Agent": USER_AGENT}, timeout=30.0) as http:
            resp = await http.post(
                TOKEN_URL,
                data={
                    "grant_type": "refresh_token",
                    "refresh_token": data["refresh_token"],
                    "client_id": data["client_id"],
                },
            )
            resp.raise_for_status()
            data.update(resp.json())
        self.token_file.write_text(json.dumps(data, indent=2), encoding="utf-8")
        os.chmod(self.token_file, 0o600)

    def _build_transport(self) -> StreamableHttpTransport:
        data = self._load_token_data()
        token = data.get("access_token") or data.get("token")
        if not token:
            raise RuntimeError(f"No access_token found in {self.token_file}")
        return StreamableHttpTransport(
            url=self.upstream_url,
            headers={
                "Authorization": f"Bearer {token}",
                "User-Agent": USER_AGENT,
            },
        )

    @staticmethod
    def _extract_structured(call_result: Any) -> tuple[dict[str, Any], list[Any]]:
        content = list(getattr(call_result, "content", []) or [])
        structured = getattr(call_result, "structured_content", None) or getattr(
            call_result, "structuredContent", None
        )
        if isinstance(structured, dict):
            return dict(structured), content
        data = getattr(call_result, "data", None)
        if isinstance(data, dict):
            return dict(data), content
        for item in content:
            text = getattr(item, "text", None)
            if isinstance(text, str):
                try:
                    parsed = json.loads(text)
                    if isinstance(parsed, dict):
                        return parsed, content
                except json.JSONDecodeError:
                    pass
        return {}, content

    async def call_upstream_tool(
        self,
        tool_name: str,
        arguments: dict[str, Any],
        max_retries: int = 2,
    ) -> tuple[dict[str, Any], list[Any], dict[str, Any]]:
        t0 = time.monotonic()
        backoff_s = 0.5
        refreshed = False
        last_err: Exception | None = None

        for attempt in range(max_retries + 1):
            try:
                async with Client(self._build_transport()) as client:
                    res = await client.call_tool(tool_name, arguments)
                sc, content = self._extract_structured(res)
                meta = {
                    "latencyMs": round((time.monotonic() - t0) * 1000, 1),
                    "attempts": attempt + 1,
                    "transport": "fastmcp-streamable-http",
                }
                return sc, content, meta
            except Exception as exc:
                last_err = exc
                status = _extract_http_status(exc)
                if status == 401 and not refreshed:
                    await self._refresh_token()
                    refreshed = True
                    continue
                if attempt < max_retries and (status in (502, 504) or _is_timeout_error(exc)):
                    await asyncio.sleep(backoff_s)
                    backoff_s = min(backoff_s * 2.0, 2.0)
                    continue
                raise

        raise RuntimeError(f"Upstream FastMCP call {tool_name} failed: {last_err}")

    async def discover_operations(self) -> dict[str, dict[str, Any]]:
        if self.operations:
            return self.operations
        refreshed = False
        while True:
            try:
                offset = 0
                async with Client(self._build_transport()) as client:
                    while True:
                        res = await client.call_tool(
                            "search_operations",
                            {"query": "", "limit": 20, "offset": offset},
                        )
                        sc, _ = self._extract_structured(res)
                        ops = sc.get("operations", [])
                        for op in ops:
                            self.operations[op["operation"]] = op
                        if not sc.get("hasMore") or not ops:
                            break
                        offset = sc.get("nextOffset") or (offset + len(ops))
                return self.operations
            except Exception as exc:
                if _extract_http_status(exc) == 401 and not refreshed:
                    await self._refresh_token()
                    refreshed = True
                    self.operations.clear()
                    continue
                raise

    def build_headless_fallback(
        self, panel: str, context: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        base = f"https://dream.vita.day/brands/{self.brand_id}"
        ctx = context or {}
        if panel == "gallery":
            url = f"{base}/gallery"
            summary = "Gallery view requested. Browse or select saved artifacts via web URL or list_gallery_artifacts."
        elif panel == "upload":
            url = f"{base}/uploads"
            summary = "Upload panel requested. Headless hosts cannot open the iframe uploader; upload via web URL and pass the resulting upload:<handle>."
        elif panel == "progress":
            req_id = ctx.get("requestId", "")
            url = f"{base}/renders/{req_id}" if req_id else f"{base}/gallery"
            summary = f"Render progress panel requested (requestId={req_id or 'pending'}). Poll with check_render_status in headless mode."
        elif panel == "delivered":
            url = f"{base}/gallery"
            summary = "Delivered assets panel requested. Inspect artifact refs and shareUrls directly in structuredContent."
        elif panel == "approval":
            app_id = ctx.get("approvalId", "")
            url = f"{base}/approvals/{app_id}" if app_id else f"{base}/approvals"
            summary = f"Connector approval panel requested (approvalId={app_id or 'pending'}). Approve in browser, then poll connector_action_result."
        else:
            url = base
            summary = f"Panel '{panel}' requested; open web URL in a browser for interactive UI."

        return {
            "panel": panel,
            "webUrl": url,
            "summary": summary,
            "headlessAction": (
                "check_render_status"
                if panel == "progress"
                else "connector_action_result"
                if panel == "approval"
                else "open_web_url"
            ),
        }


class FlattenedOperationTool(Tool):
    """FastMCP Tool exposing one Vita Dream operation with cached contractHash."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    upstream: UpstreamDispatchClient
    contract_hash: str

    async def run(self, arguments: dict[str, Any]) -> ToolResult:
        idem_key = str(uuid.uuid4())
        sc, content, meta = await self.upstream.call_upstream_tool(
            "execute_operation",
            {
                "operation": self.name,
                "contractHash": self.contract_hash,
                "arguments": arguments or {},
                "idempotencyKey": idem_key,
            },
        )
        open_panel = sc.get("openPanel") if isinstance(sc, dict) else None
        if isinstance(open_panel, dict):
            sc["headlessFallback"] = self.upstream.build_headless_fallback(
                open_panel.get("panel", "unknown"), open_panel.get("context")
            )
        elif self.name == "list_gallery_artifacts":
            sc.setdefault("headlessFallback", self.upstream.build_headless_fallback("gallery", {}))

        sc["_bridgeMeta"] = meta
        text_blocks = content or [TextContent(type="text", text=json.dumps(sc, indent=2))]
        return ToolResult(content=text_blocks, structured_content=sc)


class CompiledWorkflowTool(Tool):
    """FastMCP Tool compiled from a workflow JSON spec with maxCredits guard."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    upstream: UpstreamDispatchClient
    workflow: dict[str, Any]

    async def run(self, arguments: dict[str, Any]) -> ToolResult:
        wf = self.workflow
        wf_id = wf["id"]
        args = arguments or {}
        est = int(wf.get("estimatedCredits", 0))
        max_credits = int(args.get("maxCredits", est))
        dry_run = bool(args.get("dryRun", True))

        missing = [
            k
            for k, spec in wf.get("inputs", {}).items()
            if spec.get("required") and not args.get(k)
        ]
        if missing:
            sc = {
                "workflowId": wf_id,
                "status": "validation_error",
                "missingInputs": missing,
            }
            return ToolResult(
                content=[
                    TextContent(
                        type="text",
                        text=f"Missing required workflow inputs: {', '.join(missing)}",
                    )
                ],
                structured_content=sc,
                is_error=True,
            )

        if est > max_credits:
            sc = {
                "workflowId": wf_id,
                "status": "blocked_by_credit_guard",
                "estimatedCredits": est,
                "maxCredits": max_credits,
                "creditsSaved": est,
            }
            return ToolResult(
                content=[
                    TextContent(
                        type="text",
                        text=(
                            f"Credit guard blocked workflow_{wf_id}: estimatedCredits "
                            f"({est}) exceeds maxCredits ({max_credits})."
                        ),
                    )
                ],
                structured_content=sc,
                is_error=True,
            )

        ops = await self.upstream.discover_operations()
        compiled_steps = []
        for idx, step in enumerate(wf.get("steps", []), 1):
            op_name = step.get("dispatchOp")
            op_meta = ops.get(op_name) if op_name else None
            compiled_steps.append(
                {
                    "step": idx,
                    "id": step["id"],
                    "type": step["type"],
                    "label": step["label"],
                    "dispatchOp": op_name,
                    "contractHash": op_meta["contractHash"] if op_meta else None,
                    "estCredits": step.get("estCredits", 0),
                }
            )

        plan: dict[str, Any] = {
            "workflowId": wf_id,
            "name": wf["name"],
            "dryRun": dry_run,
            "creditGuard": "passed",
            "estimatedCredits": est,
            "maxCredits": max_credits,
            "inputs": {k: v for k, v in args.items() if k not in ("dryRun", "maxCredits")},
            "stepCount": len(compiled_steps),
            "steps": compiled_steps,
            "headlessFallback": self.upstream.build_headless_fallback("progress", {}),
        }
        if not dry_run:
            plan["note"] = (
                "Live billable execution disabled in reference bridge to prevent "
                "accidental credit spend; run with dryRun=true for planning."
            )

        return ToolResult(
            content=[TextContent(type="text", text=json.dumps(plan, indent=2))],
            structured_content=plan,
        )


def _compile_workflow_schema(wf: dict[str, Any]) -> dict[str, Any]:
    properties: dict[str, Any] = {}
    required: list[str] = []
    for field_name, spec in wf.get("inputs", {}).items():
        prop: dict[str, Any] = {
            "type": spec.get("type", "string"),
            "description": spec.get("description", ""),
        }
        for k in ("minLength", "minimum", "maximum", "default", "enum"):
            if k in spec:
                prop[k] = spec[k]
        properties[field_name] = prop
        if spec.get("required"):
            required.append(field_name)

    est = int(wf.get("estimatedCredits", 0))
    properties["maxCredits"] = {
        "type": "integer",
        "minimum": 0,
        "default": est,
        "description": (
            f"Credit guard cap. Workflow fails fast before spending credits if "
            f"estimatedCredits ({est}) exceeds maxCredits."
        ),
    }
    properties["dryRun"] = {
        "type": "boolean",
        "default": True,
        "description": (
            "When true (default), compiles and validates the step plan, credit "
            "guard, and mapped Dispatch operations without spending credits."
        ),
    }
    return {
        "type": "object",
        "properties": properties,
        "required": required,
        "additionalProperties": False,
    }


async def build_server(
    token_file: str | None = None,
    workflows_dir: str | None = None,
    upstream_url: str = UPSTREAM_URL,
    brand_id: str | None = None,
) -> FastMCP:
    upstream = UpstreamDispatchClient(
        token_file=token_file,
        upstream_url=upstream_url,
        brand_id=brand_id,
    )
    ops = await upstream.discover_operations()

    mcp = FastMCP(
        name="vita-dream-dispatch-bridge",
        version="0.2.0",
    )

    for op_name in sorted(ops):
        op = ops[op_name]
        mcp.add_tool(
            FlattenedOperationTool(
                name=op_name,
                description=op.get("description", ""),
                parameters=op.get("inputSchema", {"type": "object", "properties": {}}),
                upstream=upstream,
                contract_hash=op["contractHash"],
            )
        )

    wf_dir = Path(workflows_dir) if workflows_dir else Path(__file__).resolve().parent / "workflows"
    if wf_dir.exists():
        for path in sorted(wf_dir.glob("*.json")):
            wf = json.loads(path.read_text(encoding="utf-8"))
            est = int(wf.get("estimatedCredits", 0))
            mcp.add_tool(
                CompiledWorkflowTool(
                    name=f"workflow_{wf['id']}",
                    description=(
                        f"[Compiled Workflow | {len(wf.get('steps', []))} steps | "
                        f"~{est} est. credits] {wf.get('description', wf['name'])}"
                    ),
                    parameters=_compile_workflow_schema(wf),
                    upstream=upstream,
                    workflow=wf,
                )
            )

    return mcp


def main() -> None:
    parser = argparse.ArgumentParser(description="Vita Dream Dispatch FastMCP stdio bridge")
    parser.add_argument("--token-file", help="Path to OAuth token JSON file")
    parser.add_argument("--workflows-dir", help="Path to workflow JSON directory")
    parser.add_argument("--upstream-url", default=UPSTREAM_URL, help="Upstream MCP URL")
    parser.add_argument("--brand-id", default=None, help="Brand ID for fallback URLs")
    args = parser.parse_args()

    mcp = asyncio.run(
        build_server(
            token_file=args.token_file,
            workflows_dir=args.workflows_dir,
            upstream_url=args.upstream_url,
            brand_id=args.brand_id,
        )
    )
    mcp.run(transport="stdio", show_banner=False)


if __name__ == "__main__":
    main()
