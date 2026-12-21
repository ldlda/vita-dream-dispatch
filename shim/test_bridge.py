#!/usr/bin/env python3
"""
Smoke test for dispatch_bridge.py over stdio JSON-RPC 2.0.
Runs read-only live checks against https://dream.vita.day/api/mcp
and writes sanitized real results to live_test_output.json.
"""

import json
import subprocess
import sys
import time
from pathlib import Path


SHIM_DIR = Path(__file__).resolve().parent
BRIDGE_PATH = SHIM_DIR / "dispatch_bridge.py"
OUTPUT_PATH = SHIM_DIR / "live_test_output.json"


def rpc_call(proc: subprocess.Popen, req_id: int, method: str, params=None):
    msg = {"jsonrpc": "2.0", "id": req_id, "method": method}
    if params is not None:
        msg["params"] = params
    t0 = time.monotonic()
    assert proc.stdin is not None and proc.stdout is not None
    proc.stdin.write(json.dumps(msg) + "\n")
    proc.stdin.flush()
    line = proc.stdout.readline()
    elapsed_ms = round((time.monotonic() - t0) * 1000, 2)
    if not line:
        stderr = proc.stderr.read() if proc.stderr else ""
        raise RuntimeError(f"Bridge EOF on {method}: {stderr}")
    return json.loads(line), elapsed_ms


def main() -> int:
    proc = subprocess.Popen(
        [sys.executable, str(BRIDGE_PATH)],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
    )

    report = {
        "bridge": "dispatch_bridge.py",
        "upstream": "https://dream.vita.day/api/mcp",
        "timestampUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "tests": {},
    }

    try:
        # 1. initialize
        init_resp, init_ms = rpc_call(
            proc,
            1,
            "initialize",
            {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "test_bridge", "version": "0.1"},
            },
        )
        assert "result" in init_resp, f"initialize failed: {init_resp}"
        proc.stdin.write(
            json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n"
        )
        proc.stdin.flush()
        report["tests"]["initialize"] = {
            "ok": True,
            "latencyMs": init_ms,
            "serverInfo": init_resp["result"]["serverInfo"],
        }

        # 2. prompts/list (<5ms vs upstream 40,000ms hang)
        prompts_resp, prompts_ms = rpc_call(proc, 2, "prompts/list", {})
        assert prompts_resp["result"]["prompts"] == [], prompts_resp
        assert prompts_ms < 50.0, f"prompts/list too slow: {prompts_ms}ms"
        report["tests"]["prompts_list"] = {
            "ok": True,
            "latencyMs": prompts_ms,
            "promptsCount": len(prompts_resp["result"]["prompts"]),
            "upstreamBaselineMs": 40000,
        }

        # 3. tools/list (flat upstream ops + compiled workflows)
        tools_resp, tools_ms = rpc_call(proc, 3, "tools/list", {})
        tools = tools_resp["result"]["tools"]
        tool_names = [t["name"] for t in tools]
        workflow_tools = [n for n in tool_names if n.startswith("workflow_")]
        flat_ops = [n for n in tool_names if not n.startswith("workflow_")]
        assert len(flat_ops) == 16, f"Expected 16 flat ops, got {len(flat_ops)}"
        assert "workflow_short_film_preprod" in workflow_tools
        assert "workflow_cinematic_color_grade" in workflow_tools
        report["tests"]["tools_list"] = {
            "ok": True,
            "latencyMs": tools_ms,
            "totalTools": len(tools),
            "flatOperationsCount": len(flat_ops),
            "compiledWorkflows": workflow_tools,
        }

        # 4. Compiled workflow dryRun (maxCredits: 5000 -> passes)
        wf_pass_resp, wf_pass_ms = rpc_call(
            proc,
            4,
            "tools/call",
            {
                "name": "workflow_cinematic_color_grade",
                "arguments": {
                    "sourceVideoRef": "artifact:demo_clip_01",
                    "colorGradingStyle": "Teal & Orange Kodak 2383",
                    "maxCredits": 5000,
                    "dryRun": True,
                },
            },
        )
        wf_pass_sc = wf_pass_resp["result"]["structuredContent"]
        assert not wf_pass_resp["result"].get("isError"), wf_pass_resp
        assert wf_pass_sc["creditGuard"] == "passed"
        report["tests"]["workflow_dry_run_pass"] = {
            "ok": True,
            "latencyMs": wf_pass_ms,
            "result": wf_pass_sc,
        }

        # 5. Compiled workflow credit guard (maxCredits: 1000 -> blocked)
        wf_block_resp, wf_block_ms = rpc_call(
            proc,
            5,
            "tools/call",
            {
                "name": "workflow_cinematic_color_grade",
                "arguments": {
                    "sourceVideoRef": "artifact:demo_clip_01",
                    "colorGradingStyle": "Teal & Orange Kodak 2383",
                    "maxCredits": 1000,
                    "dryRun": True,
                },
            },
        )
        wf_block_res = wf_block_resp["result"]
        assert wf_block_res.get("isError") is True
        assert wf_block_res["structuredContent"]["status"] == "blocked_by_credit_guard"
        report["tests"]["workflow_credit_guard_block"] = {
            "ok": True,
            "latencyMs": wf_block_ms,
            "result": wf_block_res["structuredContent"],
        }

        # 6. Live read-only call: list_gallery_artifacts
        gallery_resp, gallery_ms = rpc_call(
            proc,
            6,
            "tools/call",
            {"name": "list_gallery_artifacts", "arguments": {"limit": 3}},
        )
        assert "result" in gallery_resp, f"list_gallery_artifacts error: {gallery_resp}"
        gal_res = gallery_resp["result"]
        gal_sc = gal_res.get("structuredContent", {})
        assert "headlessFallback" in gal_sc, "Missing headlessFallback injection"
        artifacts = gal_sc.get("artifacts") or gal_sc.get("items") or []
        report["tests"]["live_list_gallery_artifacts"] = {
            "ok": True,
            "latencyMs": gallery_ms,
            "bridgeMeta": gal_sc.get("_bridgeMeta"),
            "headlessFallback": gal_sc["headlessFallback"],
            "artifactCount": len(artifacts),
            "sampleArtifactIds": [
                a.get("id") or a.get("ref") for a in artifacts[:3] if isinstance(a, dict)
            ],
        }

        OUTPUT_PATH.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(report, indent=2))
        return 0
    finally:
        proc.terminate()
        proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
