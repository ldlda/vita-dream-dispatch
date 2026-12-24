"""Minimal zero-dependency Vita Dream Dispatch MCP client for image generation & edits."""

from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any

MCP_URL = "https://dream.vita.day/api/mcp"
TOKEN_URL = "https://dream.vita.day/api/v1/oauth/token"
USER_AGENT = "vita-dream-repair/0.1"
DEFAULT_TOKEN_PATH = Path("/home/opc/dev/ai20/vsf/vita-dream/.mcp-token.json")


class VitaDreamClient:
    def __init__(self, token_path: Path | str | None = None) -> None:
        self.token_path = Path(
            token_path or os.environ.get("VITA_DREAM_TOKEN_PATH") or DEFAULT_TOKEN_PATH
        )
        self._token_data: dict[str, Any] = json.loads(self.token_path.read_text())
        self._session_id: str | None = None
        self._req_id = 0
        self._contracts: dict[str, str] = {}

    def _refresh_token(self) -> None:
        data = urllib.parse.urlencode(
            {
                "grant_type": "refresh_token",
                "refresh_token": self._token_data["refresh_token"],
                "client_id": self._token_data["client_id"],
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            TOKEN_URL,
            data=data,
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": USER_AGENT,
            },
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            new_tok = json.loads(resp.read().decode("utf-8"))
        self._token_data.update(new_tok)
        self.token_path.write_text(json.dumps(self._token_data, indent=2))
        os.chmod(self.token_path, 0o600)

    def _rpc(self, method: str, params: dict[str, Any] | None = None, retry_auth: bool = True) -> dict[str, Any]:
        self._req_id += 1
        payload: dict[str, Any] = {"jsonrpc": "2.0", "id": self._req_id, "method": method}
        if params is not None:
            payload["params"] = params

        headers = {
            "Authorization": f"Bearer {self._token_data['access_token']}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "User-Agent": USER_AGENT,
        }
        if self._session_id:
            headers["Mcp-Session-Id"] = self._session_id

        req = urllib.request.Request(
            MCP_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
        )
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
                    sid = resp.headers.get("Mcp-Session-Id")
                    if sid:
                        self._session_id = sid
                    raw = resp.read().decode("utf-8")
                    ct = resp.headers.get("Content-Type", "")
                    if "text/event-stream" in ct:
                        return self._parse_sse(raw)
                    return json.loads(raw)
            except urllib.error.HTTPError as e:
                if e.code == 401 and retry_auth:
                    self._refresh_token()
                    return self._rpc(method, params, retry_auth=False)
                if e.code in (502, 504) and attempt < 2:
                    time.sleep(2 * (attempt + 1))
                    continue
                body = e.read().decode("utf-8", errors="replace")[:500]
                raise RuntimeError(f"MCP HTTP {e.code}: {body}") from e
        raise RuntimeError("MCP RPC retries exhausted")

    @staticmethod
    def _parse_sse(raw: str) -> dict[str, Any]:
        last_json: dict[str, Any] = {}
        for line in raw.splitlines():
            if line.startswith("data:"):
                chunk = line[5:].strip()
                if chunk:
                    try:
                        last_json = json.loads(chunk)
                    except json.JSONDecodeError:
                        pass
        return last_json

    def initialize(self) -> None:
        self._rpc(
            "initialize",
            {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "vita-dream-repair", "version": "0.1"},
            },
        )
        res = self._rpc(
            "tools/call",
            {"name": "search_operations", "arguments": {"query": "", "limit": 20, "offset": 0}},
        )
        content = self._extract_tool_json(res)
        ops = content.get("operations", [])
        for op in ops:
            name = op.get("operation") or op.get("name")
            ch = op.get("contractHash")
            if name and ch:
                self._contracts[name] = ch

    @staticmethod
    def _extract_tool_json(rpc_resp: dict[str, Any]) -> dict[str, Any]:
        if "error" in rpc_resp:
            raise RuntimeError(f"MCP error: {rpc_resp['error']}")
        result = rpc_resp.get("result", {})
        if isinstance(result.get("structuredContent"), dict):
            return result["structuredContent"]
        for item in result.get("content", []):
            if item.get("type") == "text":
                try:
                    return json.loads(item["text"])
                except json.JSONDecodeError:
                    return {"rawText": item["text"]}
        return result

    def execute_operation(
        self,
        operation: str,
        arguments: dict[str, Any],
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        if not self._contracts:
            self.initialize()
        if operation not in self._contracts:
            raise KeyError(f"Operation {operation} not in contract map: {list(self._contracts)}")
        call_args: dict[str, Any] = {
            "operation": operation,
            "contractHash": self._contracts[operation],
            "arguments": arguments,
        }
        if idempotency_key:
            call_args["idempotencyKey"] = idempotency_key
        resp = self._rpc("tools/call", {"name": "execute_operation", "arguments": call_args})
        return self._extract_tool_json(resp)

    def generate_image_and_download(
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

        submit = self.execute_operation("generate_image", args, idempotency_key=idem)
        request_id = (
            submit.get("requestId")
            or submit.get("request_id")
            or submit.get("data", {}).get("requestId")
        )

        # Some fast renders return artifacts inline; otherwise poll check_render_status.
        final_payload = submit
        if request_id and not self._find_artifact(submit):
            deadline = time.monotonic() + poll_timeout_s
            while time.monotonic() < deadline:
                time.sleep(3.0)
                status_resp = self.execute_operation(
                    "check_render_status", {"requestId": request_id}
                )
                final_payload = status_resp
                state = str(
                    status_resp.get("status")
                    or status_resp.get("state")
                    or status_resp.get("data", {}).get("status")
                    or ""
                ).lower()
                if self._find_artifact(status_resp):
                    break
                if state in ("failed", "error", "cancelled", "canceled"):
                    raise RuntimeError(f"Render {request_id} failed: {json.dumps(status_resp)[:400]}")

        artifact = self._find_artifact(final_payload)
        if not artifact:
            raise RuntimeError(
                f"No artifact URL returned for request {request_id}: {json.dumps(final_payload)[:600]}"
            )

        url = artifact["url"]
        out_path.parent.mkdir(parents=True, exist_ok=True)
        dl_req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(dl_req, timeout=60) as r:
            out_path.write_bytes(r.read())

        elapsed_s = round(time.monotonic() - t0, 2)
        return {
            "request_id": request_id,
            "artifact_ref": artifact["ref"],
            "artifact_url": url,
            "local_path": str(out_path),
            "elapsed_s": elapsed_s,
            "idempotency_key": idem,
            "raw_artifact": artifact,
        }

    @staticmethod
    def _find_artifact(payload: dict[str, Any]) -> dict[str, Any] | None:
        """Recursively locate the first generated image artifact with a downloadable URL."""
        candidates: list[dict[str, Any]] = []

        def walk(obj: Any) -> None:
            if isinstance(obj, dict):
                url = (
                    obj.get("previewUrl")
                    or obj.get("downloadUrl")
                    or obj.get("signedUrl")
                    or obj.get("imageUrl")
                    or obj.get("shareUrl")
                    or obj.get("url")
                )
                ref = obj.get("ref") or obj.get("artifactRef") or obj.get("id")
                if isinstance(url, str) and url.startswith("http") and not url.startswith("https://dream.vita.day/brands/"):
                    norm_ref = (
                        ref
                        if isinstance(ref, str) and ref.startswith("artifact:")
                        else (f"artifact:{ref}" if isinstance(ref, str) and ref else "")
                    )
                    candidates.append(
                        {
                            "ref": norm_ref,
                            "url": url,
                            "width": obj.get("width"),
                            "height": obj.get("height"),
                            "mime": obj.get("mediaType") or obj.get("mimeType") or obj.get("contentType"),
                        }
                    )
                for v in obj.values():
                    walk(v)
            elif isinstance(obj, list):
                for item in obj:
                    walk(item)

        walk(payload)
        # Prefer S3 presigned URLs with an explicit artifact: ref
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
