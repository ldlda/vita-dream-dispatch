#!/usr/bin/env python3
"""
Vita Dream Dispatch Bridge (stdio MCP server)
---------------------------------------------
Zero-dependency Python 3 stdio MCP server that:
1. Exposes all 16 upstream Vita Dream operations as flat, direct MCP tools
   (eliminating the 2-step search_operations + contractHash ceremony).
2. Compiles workflow specs in ./workflows/*.json into typed, cost-capped
   MCP tools (workflow_<id>) with maxCredits guard and dryRun=true default.
3. Returns prompts/list = [] in <1ms (avoiding upstream's 40s -32601 hang).
4. Injects headlessFallback URLs & summaries whenever upstream returns openPanel.
5. Retries upstream HTTP 502/504 up to 2 times with bounded backoff while
   preserving the exact same idempotencyKey.
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


UPSTREAM_URL = "https://dream.vita.day/api/mcp"
USER_AGENT = "vita-dream-dispatch-bridge/0.1"
PROTOCOL_VERSION = "2025-03-26"
SERVER_INFO = {
    "name": "vita-dream-dispatch-bridge",
    "title": "Vita Dream Dispatch Bridge",
    "version": "0.1.0",
}


class DispatchBridge:
    def __init__(
        self,
        token_file: Optional[str] = None,
        workflows_dir: Optional[str] = None,
        upstream_url: str = UPSTREAM_URL,
        brand_id: Optional[str] = None,
    ) -> None:
        self.upstream_url = upstream_url
        self.brand_id = brand_id or os.environ.get("VITA_DREAM_BRAND_ID", "default")
        self.token_file = self._resolve_token_file(token_file)
        self.workflows_dir = (
            Path(workflows_dir)
            if workflows_dir
            else Path(__file__).resolve().parent / "workflows"
        )
        self._access_token: Optional[str] = None
        self._operations: Dict[str, Dict[str, Any]] = {}
        self._workflows: Dict[str, Dict[str, Any]] = {}
        self._rpc_seq = 100
        self._load_workflows()

    def _resolve_token_file(self, token_file: Optional[str]) -> Path:
        if token_file:
            return Path(token_file).expanduser().resolve()
        env_path = os.environ.get("VITA_DREAM_TOKEN_FILE")
        if env_path:
            return Path(env_path).expanduser().resolve()
        here = Path(__file__).resolve().parent
        candidates = [
            here.parent / ".mcp-token.json",
            here.parent.parent / ".mcp-token.json",
            Path.cwd() / ".mcp-token.json",
        ]
        for cand in candidates:
            if cand.exists():
                return cand
        return candidates[1]

    def _load_token(self) -> str:
        if self._access_token:
            return self._access_token
        if not self.token_file.exists():
            raise RuntimeError(
                f"Token file not found: {self.token_file}. "
                "Pass --token-file or set VITA_DREAM_TOKEN_FILE."
            )
        with self.token_file.open("r", encoding="utf-8") as f:
            data = json.load(f)
        token = data.get("access_token") or data.get("token")
        if not token:
            raise RuntimeError(f"No access_token found in {self.token_file}")
        self._access_token = token
        return token

    def _load_workflows(self) -> None:
        self._workflows.clear()
        if not self.workflows_dir.exists():
            return
        for path in sorted(self.workflows_dir.glob("*.json")):
            with path.open("r", encoding="utf-8") as f:
                wf = json.load(f)
            wf_id = wf["id"]
            self._workflows[wf_id] = wf

    def _next_id(self) -> int:
        self._rpc_seq += 1
        return self._rpc_seq

    def _post_upstream(
        self,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        max_retries: int = 2,
    ) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        """Send JSON-RPC 2.0 POST to upstream MCP with 502/504 idempotent retry."""
        token = self._load_token()
        payload = {
            "jsonrpc": "2.0",
            "id": self._next_id(),
            "method": method,
            "params": params or {},
        }
        body = json.dumps(payload).encode("utf-8")
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "User-Agent": USER_AGENT,
        }

        last_err: Optional[Exception] = None
        backoff_s = 0.5
        t0 = time.monotonic()
        attempts = 0

        for attempt in range(max_retries + 1):
            attempts = attempt + 1
            req = urllib.request.Request(
                self.upstream_url, data=body, headers=headers, method="POST"
            )
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    raw = resp.read().decode("utf-8", errors="replace")
                    ctype = resp.headers.get("Content-Type", "")
                    cf_ray = resp.headers.get("cf-ray", "")
                    status = resp.status
                    parsed = self._parse_mcp_response(raw, ctype)
                    meta = {
                        "status": status,
                        "latencyMs": round((time.monotonic() - t0) * 1000, 1),
                        "attempts": attempts,
                        "cfRay": cf_ray,
                    }
                    return parsed, meta
            except urllib.error.HTTPError as e:
                last_err = e
                if e.code in (502, 504) and attempt < max_retries:
                    time.sleep(backoff_s)
                    backoff_s = min(backoff_s * 2.0, 2.0)
                    continue
                err_body = e.read().decode("utf-8", errors="replace")
                raise RuntimeError(
                    f"Upstream HTTP {e.code} after {attempts} attempt(s): {err_body[:400]}"
                ) from e
            except urllib.error.URLError as e:
                last_err = e
                if attempt < max_retries:
                    time.sleep(backoff_s)
                    backoff_s = min(backoff_s * 2.0, 2.0)
                    continue
                raise RuntimeError(
                    f"Upstream network error after {attempts} attempt(s): {e}"
                ) from e

        raise RuntimeError(f"Upstream call failed: {last_err}")

    @staticmethod
    def _parse_mcp_response(raw: str, content_type: str) -> Dict[str, Any]:
        if "text/event-stream" in content_type.lower() or raw.lstrip().startswith("event:"):
            last_data = None
            for line in raw.splitlines():
                if line.startswith("data:"):
                    chunk = line[5:].strip()
                    if chunk:
                        last_data = chunk
            if last_data is not None:
                return json.loads(last_data)
        return json.loads(raw)

    def _ensure_operations_cached(self) -> None:
        if self._operations:
            return
        offset = 0
        while True:
            resp, _ = self._post_upstream(
                "tools/call",
                {
                    "name": "search_operations",
                    "arguments": {"query": "", "limit": 20, "offset": offset},
                },
            )
            if "error" in resp:
                raise RuntimeError(f"search_operations failed: {resp['error']}")
            result = resp.get("result", {})
            sc = result.get("structuredContent") or {}
            ops = sc.get("operations", [])
            for op in ops:
                self._operations[op["operation"]] = op
            if not sc.get("hasMore"):
                break
            offset = sc.get("nextOffset") or (offset + len(ops))

    def _compile_workflow_tool(self, wf: Dict[str, Any]) -> Dict[str, Any]:
        properties: Dict[str, Any] = {}
        required: List[str] = []

        for field_name, spec in wf.get("inputs", {}).items():
            prop: Dict[str, Any] = {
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
            "name": f"workflow_{wf['id']}",
            "description": (
                f"[Compiled Workflow | {len(wf.get('steps', []))} steps | "
                f"~{est} est. credits] {wf.get('description', wf['name'])}"
            ),
            "inputSchema": {
                "type": "object",
                "properties": properties,
                "required": required,
                "additionalProperties": False,
            },
        }

    def _build_headless_fallback(
        self, panel: str, context: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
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

    def _augment_with_headless_fallback(
        self, result: Dict[str, Any], op_name: str
    ) -> Dict[str, Any]:
        sc = result.get("structuredContent")
        open_panel = None
        if isinstance(sc, dict) and "openPanel" in sc:
            open_panel = sc["openPanel"]
        elif isinstance(result.get("openPanel"), dict):
            open_panel = result["openPanel"]

        if isinstance(open_panel, dict):
            panel = open_panel.get("panel", "unknown")
            ctx = open_panel.get("context")
            fallback = self._build_headless_fallback(panel, ctx)
            if isinstance(sc, dict):
                sc["headlessFallback"] = fallback
            else:
                result["headlessFallback"] = fallback
        elif op_name == "list_gallery_artifacts" and isinstance(sc, dict):
            sc.setdefault(
                "headlessFallback",
                self._build_headless_fallback("gallery", {}),
            )
        return result

    def _execute_compiled_workflow(
        self, wf_id: str, args: Dict[str, Any]
    ) -> Dict[str, Any]:
        wf = self._workflows[wf_id]
        est = int(wf.get("estimatedCredits", 0))
        max_credits = int(args.get("maxCredits", est))
        dry_run = bool(args.get("dryRun", True))

        missing = [
            k
            for k, spec in wf.get("inputs", {}).items()
            if spec.get("required") and not args.get(k)
        ]
        if missing:
            return {
                "isError": True,
                "content": [
                    {
                        "type": "text",
                        "text": f"Missing required workflow inputs: {', '.join(missing)}",
                    }
                ],
                "structuredContent": {
                    "workflowId": wf_id,
                    "status": "validation_error",
                    "missingInputs": missing,
                },
            }

        if est > max_credits:
            return {
                "isError": True,
                "content": [
                    {
                        "type": "text",
                        "text": (
                            f"Credit guard blocked workflow_{wf_id}: estimatedCredits "
                            f"({est}) exceeds maxCredits ({max_credits})."
                        ),
                    }
                ],
                "structuredContent": {
                    "workflowId": wf_id,
                    "status": "blocked_by_credit_guard",
                    "estimatedCredits": est,
                    "maxCredits": max_credits,
                    "creditsSaved": est,
                },
            }

        self._ensure_operations_cached()
        compiled_steps = []
        for idx, step in enumerate(wf.get("steps", []), 1):
            op_name = step.get("dispatchOp")
            op_meta = self._operations.get(op_name) if op_name else None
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

        plan = {
            "workflowId": wf_id,
            "name": wf["name"],
            "dryRun": dry_run,
            "creditGuard": "passed",
            "estimatedCredits": est,
            "maxCredits": max_credits,
            "inputs": {k: v for k, v in args.items() if k not in ("dryRun", "maxCredits")},
            "stepCount": len(compiled_steps),
            "steps": compiled_steps,
            "headlessFallback": self._build_headless_fallback("progress", {}),
        }

        if not dry_run:
            plan["note"] = (
                "Live billable execution disabled in reference bridge to prevent "
                "accidental credit spend; run with dryRun=true for planning."
            )

        return {
            "content": [{"type": "text", "text": json.dumps(plan, indent=2)}],
            "structuredContent": plan,
        }

    def handle_request(self, req: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        method = req.get("method")
        req_id = req.get("id")
        params = req.get("params") or {}

        # Notifications have no id and expect no response
        if req_id is None:
            return None

        try:
            if method == "initialize":
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "protocolVersion": PROTOCOL_VERSION,
                        "capabilities": {"tools": {}, "resources": {}, "prompts": {}},
                        "serverInfo": SERVER_INFO,
                    },
                }

            if method == "prompts/list":
                # Instant local response instead of upstream's 40s -32601 hang
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"prompts": []},
                }

            if method == "resources/list":
                resp, _ = self._post_upstream("resources/list", params)
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": resp.get("result", {"resources": []}),
                }

            if method == "tools/list":
                self._ensure_operations_cached()
                tools: List[Dict[str, Any]] = []
                for op_name in sorted(self._operations):
                    op = self._operations[op_name]
                    tools.append(
                        {
                            "name": op_name,
                            "description": op["description"],
                            "inputSchema": op["inputSchema"],
                        }
                    )
                for wf_id in sorted(self._workflows):
                    tools.append(self._compile_workflow_tool(self._workflows[wf_id]))
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"tools": tools},
                }

            if method == "tools/call":
                tool_name = params.get("name", "")
                arguments = params.get("arguments") or {}

                if tool_name.startswith("workflow_"):
                    wf_id = tool_name[len("workflow_") :]
                    if wf_id not in self._workflows:
                        raise RuntimeError(f"Unknown workflow tool: {tool_name}")
                    res = self._execute_compiled_workflow(wf_id, arguments)
                    return {"jsonrpc": "2.0", "id": req_id, "result": res}

                self._ensure_operations_cached()
                if tool_name not in self._operations:
                    raise RuntimeError(f"Unknown operation: {tool_name}")
                op = self._operations[tool_name]
                idem_key = str(uuid.uuid4())
                resp, meta = self._post_upstream(
                    "tools/call",
                    {
                        "name": "execute_operation",
                        "arguments": {
                            "operation": tool_name,
                            "contractHash": op["contractHash"],
                            "arguments": arguments,
                            "idempotencyKey": idem_key,
                        },
                    },
                )
                if "error" in resp:
                    return {"jsonrpc": "2.0", "id": req_id, "error": resp["error"]}
                result = resp.get("result", {})
                result = self._augment_with_headless_fallback(result, tool_name)
                if isinstance(result.get("structuredContent"), dict):
                    result["structuredContent"]["_bridgeMeta"] = meta
                return {"jsonrpc": "2.0", "id": req_id, "result": result}

            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }

        except Exception as exc:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32000, "message": str(exc)},
            }

    def serve_stdio(self) -> None:
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            try:
                req = json.loads(line)
            except json.JSONDecodeError as exc:
                sys.stdout.write(
                    json.dumps(
                        {
                            "jsonrpc": "2.0",
                            "id": None,
                            "error": {"code": -32700, "message": f"Parse error: {exc}"},
                        }
                    )
                    + "\n"
                )
                sys.stdout.flush()
                continue

            resp = self.handle_request(req)
            if resp is not None:
                sys.stdout.write(json.dumps(resp) + "\n")
                sys.stdout.flush()


def main() -> None:
    parser = argparse.ArgumentParser(description="Vita Dream Dispatch stdio MCP bridge")
    parser.add_argument("--token-file", help="Path to OAuth token JSON file")
    parser.add_argument("--workflows-dir", help="Path to workflow JSON directory")
    parser.add_argument("--upstream-url", default=UPSTREAM_URL, help="Upstream MCP URL")
    parser.add_argument("--brand-id", default=None, help="Brand ID for fallback URLs")
    args = parser.parse_args()

    bridge = DispatchBridge(
        token_file=args.token_file,
        workflows_dir=args.workflows_dir,
        upstream_url=args.upstream_url,
        brand_id=args.brand_id,
    )
    bridge.serve_stdio()


if __name__ == "__main__":
    main()
