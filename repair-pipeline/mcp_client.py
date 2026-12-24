"""Vita Dream Dispatch MCP client powered by FastMCP (Streamable HTTP + OAuth refresh)."""

from __future__ import annotations

import asyncio
import json
import os
import time
import uuid
from pathlib import Path
from typing import Any, Iterator

import httpx
from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport

MCP_URL = "https://dream.vita.day/api/mcp"
TOKEN_URL = "https://dream.vita.day/api/v1/oauth/token"
USER_AGENT = "vita-dream-repair/0.2"


def _default_token_path() -> Path:
    repo_parent = Path(__file__).resolve().parents[2] / ".mcp-token.json"
    if repo_parent.exists():
        return repo_parent
    return Path.cwd() / ".mcp-token.json"


def _iter_exception_chain(exc: BaseException) -> Iterator[BaseException]:
    """Walk __cause__, __context__, and BaseExceptionGroup sub-exceptions without cycles."""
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
    """Return HTTP status code from httpx / httpx2 HTTPStatusError in an exception chain."""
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


class VitaDreamClient:
    """Synchronous facade over an async FastMCP Streamable HTTP client."""

    def __init__(self, token_path: Path | str | None = None) -> None:
        self.token_path = Path(
            token_path or os.environ.get("VITA_DREAM_TOKEN_PATH") or _default_token_path()
        )
        self._token_data: dict[str, Any] = json.loads(self.token_path.read_text())
        self._contracts: dict[str, str] = {}

    def _save_token(self) -> None:
        self.token_path.write_text(json.dumps(self._token_data, indent=2))
        os.chmod(self.token_path, 0o600)

    async def _refresh_token(self) -> None:
        if not self._token_data.get("refresh_token"):
            raise RuntimeError("OAuth access token expired and no refresh_token is available.")
        async with httpx.AsyncClient(headers={"User-Agent": USER_AGENT}, timeout=30.0) as http:
            resp = await http.post(
                TOKEN_URL,
                data={
                    "grant_type": "refresh_token",
                    "refresh_token": self._token_data["refresh_token"],
                    "client_id": self._token_data["client_id"],
                },
            )
            resp.raise_for_status()
            self._token_data.update(resp.json())
            self._save_token()

    def _build_transport(self) -> StreamableHttpTransport:
        return StreamableHttpTransport(
            url=MCP_URL,
            headers={
                "Authorization": f"Bearer {self._token_data['access_token']}",
                "User-Agent": USER_AGENT,
            },
        )

    @staticmethod
    def _extract_result_json(call_result: Any) -> dict[str, Any]:
        structured = getattr(call_result, "structured_content", None) or getattr(
            call_result, "structuredContent", None
        )
        if isinstance(structured, dict):
            return structured
        data = getattr(call_result, "data", None)
        if isinstance(data, dict):
            return data
        for item in getattr(call_result, "content", []) or []:
            text = getattr(item, "text", None)
            if isinstance(text, str):
                try:
                    return json.loads(text)
                except json.JSONDecodeError:
                    return {"rawText": text}
        return {}

    async def _call_tool(
        self,
        tool_name: str,
        arguments: dict[str, Any],
        client: Client | None = None,
    ) -> dict[str, Any]:
        """Execute a FastMCP tool call, reusing `client` when provided and retrying 401/502/504."""
        refreshed = False
        last_err: Exception | None = None
        active_client = client

        for attempt in range(3):
            try:
                if active_client is not None:
                    res = await active_client.call_tool(tool_name, arguments)
                else:
                    async with Client(self._build_transport()) as ephemeral:
                        res = await ephemeral.call_tool(tool_name, arguments)
                return self._extract_result_json(res)
            except Exception as exc:
                last_err = exc
                status = _extract_http_status(exc)
                if status == 401 and not refreshed:
                    await self._refresh_token()
                    refreshed = True
                    # Reconnect with refreshed token rather than reusing stale auth header
                    active_client = None
                    continue
                if attempt < 2 and (status in (502, 504) or _is_timeout_error(exc)):
                    await asyncio.sleep(2 * (attempt + 1))
                    continue
                raise
        raise RuntimeError(f"FastMCP call {tool_name} failed after retries: {last_err}")

    async def _load_contracts(self, client: Client) -> dict[str, str]:
        offset = 0
        while True:
            payload = await self._call_tool(
                "search_operations",
                {"query": "", "limit": 20, "offset": offset},
                client=client,
            )
            ops = payload.get("operations", [])
            for op in ops:
                name = op.get("operation") or op.get("name")
                ch = op.get("contractHash")
                if name and ch:
                    self._contracts[name] = ch
            if not payload.get("hasMore") or not ops:
                break
            offset += len(ops)
        return dict(self._contracts)

    async def _ainitialize(self) -> dict[str, str]:
        async with Client(self._build_transport()) as client:
            return await self._load_contracts(client)

    async def _execute_on_client(
        self,
        client: Client,
        operation: str,
        arguments: dict[str, Any],
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        if not self._contracts:
            await self._load_contracts(client)
        if operation not in self._contracts:
            raise KeyError(f"Operation {operation} not in contract map: {sorted(self._contracts)}")
        call_args: dict[str, Any] = {
            "operation": operation,
            "contractHash": self._contracts[operation],
            "arguments": arguments,
        }
        if idempotency_key:
            call_args["idempotencyKey"] = idempotency_key
        return await self._call_tool("execute_operation", call_args, client=client)

    async def _aexecute_operation(
        self,
        operation: str,
        arguments: dict[str, Any],
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        async with Client(self._build_transport()) as client:
            return await self._execute_on_client(client, operation, arguments, idempotency_key)

    async def _agenerate_image_and_download(
        self,
        prompt: str,
        out_path: Path,
        aspect_ratio: str = "4:5",
        refs: list[dict[str, str]] | None = None,
        poll_timeout_s: int = 180,
    ) -> dict[str, Any]:
        t0 = time.monotonic()
        idem = f"repair-{uuid.uuid4().hex[:16]}"
        args: dict[str, Any] = {
            "prompt": prompt,
            "aspectRatio": aspect_ratio,
            "count": 1,
        }
        if refs:
            args["refs"] = refs

        # Hold one FastMCP session across contract discovery, render submit, and polling loop.
        async with Client(self._build_transport()) as client:
            submit = await self._execute_on_client(
                client, "generate_image", args, idempotency_key=idem
            )
            request_id = (
                submit.get("requestId")
                or submit.get("request_id")
                or submit.get("data", {}).get("requestId")
            )

            final_payload = submit
            if request_id and not self._find_artifact(submit):
                deadline = time.monotonic() + poll_timeout_s
                while time.monotonic() < deadline:
                    await asyncio.sleep(3.0)
                    status_resp = await self._execute_on_client(
                        client, "check_render_status", {"requestId": request_id}
                    )
                    final_payload = status_resp
                    if self._find_artifact(status_resp):
                        break
                    state = str(
                        status_resp.get("status")
                        or status_resp.get("state")
                        or status_resp.get("data", {}).get("status")
                        or ""
                    ).lower()
                    if state in ("failed", "error", "cancelled", "canceled"):
                        raise RuntimeError(
                            f"Render {request_id} failed: {json.dumps(status_resp)[:400]}"
                        )

        artifact = self._find_artifact(final_payload)
        if not artifact:
            raise RuntimeError(
                f"No artifact URL returned for request {request_id}: {json.dumps(final_payload)[:600]}"
            )

        out_path.parent.mkdir(parents=True, exist_ok=True)
        async with httpx.AsyncClient(headers={"User-Agent": USER_AGENT}, timeout=60.0) as http:
            resp = await http.get(artifact["url"])
            resp.raise_for_status()
            out_path.write_bytes(resp.content)

        return {
            "request_id": request_id,
            "artifact_ref": artifact["ref"],
            "artifact_url": artifact["url"],
            "local_path": str(out_path),
            "elapsed_s": round(time.monotonic() - t0, 2),
            "idempotency_key": idem,
            "raw_artifact": artifact,
        }

    # ---- Synchronous public API ----

    def initialize(self) -> dict[str, str]:
        return asyncio.run(self._ainitialize())

    def execute_operation(
        self,
        operation: str,
        arguments: dict[str, Any],
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        return asyncio.run(self._aexecute_operation(operation, arguments, idempotency_key))

    def generate_image_and_download(
        self,
        prompt: str,
        out_path: Path,
        aspect_ratio: str = "4:5",
        refs: list[dict[str, str]] | None = None,
        poll_timeout_s: int = 180,
    ) -> dict[str, Any]:
        return asyncio.run(
            self._agenerate_image_and_download(prompt, out_path, aspect_ratio, refs, poll_timeout_s)
        )

    @staticmethod
    def _find_artifact(payload: dict[str, Any]) -> dict[str, Any] | None:
        """Recursively locate the first generated image artifact with a downloadable URL and artifact: ref."""
        import re

        candidates: list[dict[str, Any]] = []
        all_artifact_refs: list[str] = []

        def walk(obj: Any, parent_ref: str = "") -> None:
            if isinstance(obj, str):
                if obj.startswith("artifact:") and len(obj) > len("artifact:"):
                    all_artifact_refs.append(obj)
                return
            if isinstance(obj, dict):
                raw_ref = (
                    obj.get("ref")
                    or obj.get("artifactRef")
                    or obj.get("artifactId")
                    or obj.get("id")
                    or parent_ref
                )
                norm_ref = (
                    raw_ref
                    if isinstance(raw_ref, str) and raw_ref.startswith("artifact:")
                    else (f"artifact:{raw_ref}" if isinstance(raw_ref, str) and raw_ref else "")
                )
                if norm_ref.startswith("artifact:"):
                    all_artifact_refs.append(norm_ref)
                url = (
                    obj.get("previewUrl")
                    or obj.get("downloadUrl")
                    or obj.get("signedUrl")
                    or obj.get("imageUrl")
                    or obj.get("shareUrl")
                    or obj.get("url")
                )
                if (
                    isinstance(url, str)
                    and url.startswith("http")
                    and not url.startswith("https://dream.vita.day/brands/")
                ):
                    ref_for_url = norm_ref
                    if not ref_for_url:
                        m = re.search(r"/creatives/([0-9a-fA-F-]{16,})\.", url)
                        if m:
                            ref_for_url = f"artifact:{m.group(1)}"
                    candidates.append(
                        {
                            "ref": ref_for_url,
                            "url": url,
                            "width": obj.get("width"),
                            "height": obj.get("height"),
                            "mime": obj.get("mediaType")
                            or obj.get("mimeType")
                            or obj.get("contentType"),
                        }
                    )
                for v in obj.values():
                    walk(v, norm_ref)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item, parent_ref)

        walk(payload)
        # Backfill ref from any sibling artifact:<id> found in the same payload
        fallback_ref = all_artifact_refs[0] if all_artifact_refs else ""
        for c in candidates:
            if not c["ref"] and fallback_ref:
                c["ref"] = fallback_ref

        for c in candidates:
            if "s3." in c["url"] and c["ref"].startswith("artifact:"):
                return c
        for c in candidates:
            if "s3." in c["url"]:
                return c
        for c in candidates:
            if c["ref"].startswith("artifact:"):
                return c
        return candidates[0] if candidates else None
