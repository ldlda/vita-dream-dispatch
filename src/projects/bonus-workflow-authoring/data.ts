export interface WireEvent {
  id: string;
  turn: 1 | 2 | 3;
  timeMs: number;
  durationMs?: number;
  channel: 'assistant-sse' | 'live-sse' | 'validate-http' | 'put-http';
  kind: 'presence' | 'tool-call' | 'tool-result' | 'hitl-gate' | 'live-edit' | 'http-probe';
  label: string;
  endpoint: string;
  note: string;
  overheadFlag?: string;
  payload: Record<string, unknown>;
}

export const CAPTURED_WIRE_EVENTS: WireEvent[] = [
  {
    id: 'live-hello',
    turn: 1,
    timeMs: 256,
    channel: 'live-sse',
    kind: 'presence',
    label: 'Canvas subscribes to /live SSE',
    endpoint: 'GET /api/v1/brands/:id/workflows/:wfId/live?fromSeq=1',
    note: 'Opens a persistent CRDT/presence stream. When Ask Dream runs, pam joins as a virtual editor peer (actor.id = "pam").',
    payload: {
      type: 'data-workflow-live',
      data: {
        kind: 'presence',
        peer: {
          clientId: 'agent:<userId>',
          actor: { id: 'pam', kind: 'agent', name: 'Vita Dream', color: '#0079FF' },
          role: 'editor',
          state: { cursor: null, status: 'Drafting new steps…', claim: null },
        },
      },
    },
  },
  {
    id: 'catalog-call',
    turn: 1,
    timeMs: 3199,
    durationMs: 102,
    channel: 'assistant-sse',
    kind: 'tool-call',
    label: 'read_node_catalog (private 2020-12 Schema)',
    endpoint: 'POST /api/v1/brands/:id/workflows/:wfId/assistant',
    note: 'Ask Dream pulls JSON Schema Draft 2020-12 definitions + ResourceRef URI docs for ask, text, if, image, and video nodes. Never exposed on /api/mcp.',
    payload: {
      toolName: 'read_node_catalog',
      input: { types: ['ask', 'text', 'if', 'image', 'video'] },
      outputSample: {
        ok: true,
        items: [
          {
            type: 'ask',
            execution: 'input',
            tool: 'clarify',
            schema: {
              $schema: 'https://json-schema.org/draft/2020-12/schema',
              type: 'object',
              required: ['fields'],
              additionalProperties: false,
            },
          },
          {
            type: 'text',
            execution: 'external',
            tool: 'generate_text',
            defaults: { prompt: '', refs: [] },
          },
        ],
      },
    },
  },
  {
    id: 'playbook-check',
    turn: 1,
    timeMs: 3220,
    durationMs: 123,
    channel: 'assistant-sse',
    kind: 'tool-call',
    label: 'search_workspace_resources (only MCP overlap)',
    endpoint: 'POST /api/v1/brands/:id/workflows/:wfId/assistant',
    note: 'Pipelined 21 ms after read_node_catalog. This is the single tool name shared between Ask Dream and Dispatch /api/mcp.',
    payload: {
      toolName: 'search_workspace_resources',
      input: { kinds: ['playbook'] },
      output: { ok: true, groups: [], truncated: false, hasMore: false },
    },
  },
  {
    id: 'check-changes',
    turn: 1,
    timeMs: 15482,
    durationMs: 92,
    channel: 'assistant-sse',
    kind: 'tool-result',
    label: 'check_changes dry-run (9 ops, 92 ms)',
    endpoint: 'POST /api/v1/brands/:id/workflows/:wfId/assistant',
    note: 'Server dry-runs 5 add_step + 4 connect ops in 92 ms. Notice Ask Dream directly pins model slugs (claude-sonnet-5-5, gpt-image-2.5-flare, veo-3.1-lite) forbidden on /api/mcp.',
    payload: {
      toolName: 'check_changes',
      inputSummary: {
        opsCount: 9,
        pinnedModels: [
          'vsf-prod/anthropic/claude-sonnet-5-5',
          'vsf-prod/azure/gpt-image-2.5-flare',
          'vsf-prod/vertex/veo-3.1-lite-generate-001',
        ],
      },
      output: {
        ok: true,
        valid: true,
        revision: 1,
        changedNodeIds: ['ask-brief', 'write-brief', 'is-poster', 'poster-image', 'reel-video'],
        removedNodeIds: [],
        blockingIssues: [],
        existingIssues: [],
        playbookProblems: [],
        note: 'Valid. Propose it with propose_changes when the diagnosis is complete.',
      },
    },
  },
  {
    id: 'propose-changes',
    turn: 1,
    timeMs: 20216,
    durationMs: 4165,
    channel: 'assistant-sse',
    kind: 'hitl-gate',
    label: 'propose_changes re-emits all 9 ops (4,165 ms)',
    endpoint: 'POST /api/v1/brands/:id/workflows/:wfId/assistant',
    note: 'Because check_changes does not return a proposal handle/hash, the LLM regenerates the exact same 9-op JSON array across 186 tool-input-delta chunks just to render the Apply card.',
    overheadFlag: '186 chunks · 4.17s duplicate JSON regeneration',
    payload: {
      toolName: 'propose_changes',
      streamedChunks: 186,
      elapsedMs: 4165,
      input: {
        title: 'Poster/Reel launch workflow (5 steps)',
        ops: [
          { op: 'add_step', id: 'ask-brief', type: 'ask' },
          { op: 'add_step', id: 'write-brief', type: 'text', model: 'vsf-prod/anthropic/claude-sonnet-5-5' },
          { op: 'add_step', id: 'is-poster', type: 'if', ref: '@step:ask-brief/format', value: 'Poster' },
          { op: 'add_step', id: 'poster-image', type: 'image', model: 'vsf-prod/azure/gpt-image-2.5-flare' },
          { op: 'add_step', id: 'reel-video', type: 'video', model: 'vsf-prod/vertex/veo-3.1-lite-generate-001' },
          { op: 'connect', source: 'ask-brief', target: 'write-brief' },
          { op: 'connect', source: 'write-brief', target: 'is-poster' },
          { op: 'connect', source: 'is-poster', target: 'poster-image', port: 'then' },
          { op: 'connect', source: 'is-poster', target: 'reel-video', port: 'else' },
        ],
      },
    },
  },
  {
    id: 'apply-live-edit',
    turn: 2,
    timeMs: 24381,
    durationMs: 6448,
    channel: 'live-sse',
    kind: 'live-edit',
    label: 'Apply button → tool resume → /live node.put',
    endpoint: 'POST /assistant (tool-propose_changes) → /live seq=2',
    note: 'Clicking Apply posts a client tool-output back to /assistant. The server commits revision 2 and broadcasts lower-level CRDT ops (node.put with auto-layout x/y) on /live.',
    payload: {
      clientResumeBody: {
        role: 'assistant',
        parts: [
          {
            type: 'tool-propose_changes',
            state: 'output-available',
            output: { approved: true, run: false },
          },
        ],
      },
      liveBroadcast: {
        kind: 'edit',
        seq: 2,
        actor: { id: 'pam', kind: 'agent' },
        ops: [
          { op: 'node.put', node: { id: 'ask-brief', type: 'ask', position: { x: 80, y: 200 } } },
          { op: 'node.put', node: { id: 'write-brief', type: 'text', position: { x: 440, y: 200 } } },
        ],
      },
    },
  },
  {
    id: 'incremental-edit',
    turn: 3,
    timeMs: 3943,
    durationMs: 3251,
    channel: 'assistant-sse',
    kind: 'tool-call',
    label: 'Turn 2: 1-field edit takes 7.2s total',
    endpoint: 'POST /api/v1/brands/:id/workflows/:wfId/assistant',
    note: 'Changing a single field (aspectRatio 2:3 → 4:5) still pays check_changes (77 ms) + LLM pause + propose_changes duplicate emit (227 ms) = 7,194 ms before clicking Apply.',
    overheadFlag: '7.19s for a 1-field JSON patch',
    payload: {
      checkChangesMs: 77,
      totalTurnMs: 7194,
      op: {
        op: 'update_step',
        id: 'poster-image',
        config: { aspectRatio: '4:5' },
        why: 'Author asked for a 4:5 poster ratio.',
      },
    },
  },
];

export type ValidatorScenarioId = 'clean' | 'bad-ref' | 'source-drift' | 'canonical';

export interface ValidatorScenario {
  id: ValidatorScenarioId;
  label: string;
  shortLabel: string;
  httpStatus: number;
  latencyMs: number;
  badgeText: string;
  badgeTone: 'valid' | 'error' | 'improved';
  snippetTitle: string;
  snippet: string;
  vitaLiveResponse: Record<string, unknown>;
  repairableResponse: Record<string, unknown>;
  summaryLine: string;
}

export const VALIDATOR_SCENARIOS: ValidatorScenario[] = [
  {
    id: 'clean',
    label: 'Clean 5-step DAG (Live Measured)',
    shortLabel: 'Clean DAG',
    httpStatus: 200,
    latencyMs: 42,
    badgeText: '0 issues · 42 ms',
    badgeTone: 'valid',
    snippetTitle: 'POST /api/v1/brands/:id/workflows/validate',
    snippet: `{
  "nodes": [
    { "id": "ask-brief", "type": "ask", "config": { "fields": [
      { "key": "product_name", "required": true },
      { "key": "format", "options": ["Poster", "Reel"], "required": true },
      { "key": "launch_date", "required": true }
    ] } },
    { "id": "write-brief", "type": "text", "config": {
      "model": "vsf-prod/anthropic/claude-sonnet-5-5",
      "prompt": "Product: @step:ask-brief/product_name\\nFormat: @step:ask-brief/format"
    } },
    { "id": "is-poster", "type": "if", "config": {
      "ref": "@step:ask-brief/format", "op": "equals", "value": "Poster"
    } }
  ],
  "edges": [
    { "id": "ask-brief->write-brief", "source": "ask-brief", "target": "write-brief" },
    { "id": "write-brief->is-poster", "source": "write-brief", "target": "is-poster" }
  ]
}`,
    vitaLiveResponse: {
      statusCode: 200,
      measuredTimingsMs: [42, 41, 42],
      data: { issues: [] },
    },
    repairableResponse: {
      valid: true,
      revisionHint: 2,
      estimatedCredits: { posterBranch: 1, reelBranch: 8 },
      issues: [],
      nextAction: 'PUT /api/v1/brands/:id/workflows/:wfId with revision: 2',
    },
    summaryLine: 'Stateless validation already runs in 41–42 ms on live production. No chat turn or LLM needed.',
  },
  {
    id: 'bad-ref',
    label: 'Broken @step Reference (Live Captured)',
    shortLabel: 'Broken @step ref',
    httpStatus: 200,
    latencyMs: 42,
    badgeText: '1 error caught',
    badgeTone: 'error',
    snippetTitle: 'Injected typo in write-brief.config.prompt',
    snippet: `{
  "id": "write-brief",
  "type": "text",
  "config": {
    "model": "vsf-prod/anthropic/claude-sonnet-5-5",
    "prompt": "Launch brief for @step:ask-brief/nonexistent_field"
  }
}`,
    vitaLiveResponse: {
      statusCode: 200,
      message: 'Success',
      data: {
        issues: [
          {
            nodeId: 'write-brief',
            field: 'prompt',
            message:
              'Invalid result path: @step:ask-brief/nonexistent_field. Choose a field, shot, or iteration; document properties are not reference paths.',
          },
        ],
      },
    },
    repairableResponse: {
      valid: false,
      remoteStatus: 'not_run (caught locally before HTTP call)',
      issues: [
        {
          code: 'invalid_source_path',
          severity: 'blocking',
          nodeId: 'write-brief',
          path: 'nodes[1].inputs[0].path',
          badValue: 'step.ask-brief.nonexistent_field',
          availablePaths: [
            'step.ask-brief.product_name',
            'step.ask-brief.format',
            'step.ask-brief.launch_date',
          ],
        },
      ],
      nextActions: {
        canContinue: true,
        recommendedNextStep: 'Replace path with an availablePath locally and re-run validate.',
      },
    },
    summaryLine: 'Live /validate already catches broken @step paths; structured availablePaths lets a coding agent self-heal in one deterministic edit.',
  },
  {
    id: 'source-drift',
    label: 'Source Drift: Deleted / Disabled Model (Live Captured)',
    shortLabel: 'Source Drift',
    httpStatus: 200,
    latencyMs: 42,
    badgeText: '2 duplicate issues',
    badgeTone: 'error',
    snippetTitle: 'Stale model slug on poster-image.config.model',
    snippet: `{
  "id": "poster-image",
  "type": "image",
  "config": {
    "model": "vsf-prod/fake/deleted-model-v0",
    "aspectRatio": "4:5",
    "count": 1
  }
}`,
    vitaLiveResponse: {
      statusCode: 200,
      message: 'Success',
      data: {
        issues: [
          {
            nodeId: 'poster-image',
            field: 'model',
            message: 'Invalid input',
          },
          {
            nodeId: 'poster-image',
            field: 'model',
            message:
              'vsf-prod/fake/deleted-model-v0 is not allowed in this workspace. Pick an allowed model to run this step.',
          },
        ],
      },
    },
    repairableResponse: {
      valid: false,
      issues: [
        {
          code: 'SOURCE_DRIFT_MODEL_UNAVAILABLE',
          severity: 'blocking',
          nodeId: 'poster-image',
          jsonPointer: '/nodes/3/config/model',
          badValue: 'vsf-prod/fake/deleted-model-v0',
          allowedReplacements: [
            'vsf-prod/azure/gpt-image-2.5-flare',
            'vsf-prod/google/imagen-4-fast',
          ],
          nextAction: 'Bind poster-image to a workspace-enabled image model or deploy via logical capability alias.',
        },
      ],
    },
    summaryLine: 'Live /validate catches workspace model-policy drift, but emits a noisy duplicate "Invalid input" and omits allowedReplacements.',
  },
  {
    id: 'canonical',
    label: 'Proposed: Canonical Bindings + Deployment Contract',
    shortLabel: 'Canonical Spec',
    httpStatus: 200,
    latencyMs: 41,
    badgeText: 'Portable · Diffable',
    badgeTone: 'improved',
    snippetTitle: 'workflow.json with explicit { target, path } bindings',
    snippet: `{
  "$schema": "https://dream.vita.day/schemas/workflow.v1.json",
  "id": "poster-reel-launch",
  "nodes": [
    {
      "id": "write-brief",
      "type": "text",
      "capability": "brand.text.default",
      "inputs": [
        { "target": "product_name", "path": "step.ask-brief.product_name" },
        { "target": "format", "path": "step.ask-brief.format" },
        { "target": "launch_date", "path": "step.ask-brief.launch_date" }
      ],
      "outputs": [
        { "source": "brief_markdown", "target": "state.creative_brief" }
      ]
    }
  ]
}`,
    vitaLiveResponse: {
      note: 'PUT /api/v1/brands/:id/workflows/:wfId already enforces optimistic concurrency via revision.',
      livePutContract: {
        requiredBodyKeys: ['name', 'description', 'graph', 'revision'],
        observedErrorWhenMissingRevision:
          'revision: Send the revision returned when the workflow was last read.',
      },
    },
    repairableResponse: {
      valid: true,
      schemaValidatedLocally: true,
      bindingGraphEdgesDerived: 3,
      deploymentBindings: {
        'brand.text.default': 'vsf-prod/anthropic/claude-sonnet-5-5',
        'brand.image.poster': 'vsf-prod/azure/gpt-image-2.5-flare',
        'brand.video.vertical': 'vsf-prod/vertex/veo-3.1-lite-generate-001',
      },
      syncCommand: 'dream wf validate workflow.json && dream wf push workflow.json --revision 2',
    },
    summaryLine: 'Paths live in typed structs instead of regex-parsed prompt text, and model slugs move into deployment bindings so workflows survive model churn.',
  },
];

export interface AuthoringModeRow {
  mode: string;
  shortLabel: string;
  wallTimeSec: number;
  networkCalls: number;
  toolVerbsInContext: number;
  notes: string;
}

export const AUTHORING_BENCHMARK_ROWS: AuthoringModeRow[] = [
  {
    mode: 'Ask Dream SSE (Live)',
    shortLabel: 'Ask Dream (Live)',
    wallTimeSec: 30.8,
    networkCalls: 2,
    toolVerbsInContext: 4,
    notes: '24.38s Turn 1 (incl. 4.17s duplicate propose_changes) + 6.45s Apply resume',
  },
  {
    mode: 'Chatty Graph-RPC MCP',
    shortLabel: 'Chatty Graph MCP',
    wallTimeSec: 18.5,
    networkCalls: 11,
    toolVerbsInContext: 27,
    notes: '~27 draft mutation verbs in context; 9+ sequential step/bind/branch calls + compile',
  },
  {
    mode: 'Local JSON + Validate + PUT',
    shortLabel: 'Local JSON + Sync',
    wallTimeSec: 0.25,
    networkCalls: 2,
    toolVerbsInContext: 3,
    notes: 'Local file edit + 42 ms POST /validate + ~120 ms PUT /workflows/:id (revision lock)',
  },
];

export const SYNC_COMPARISON_SNIPPETS = {
  askDream: {
    title: 'Ask Dream today (private chat loop)',
    meta: '30.8s wall time · 186 streamed delta chunks · no git diff · no external CLI',
    code: `# Turn 1: POST /api/v1/brands/:id/workflows/:wfId/assistant (24,381 ms)
→ tool: read_node_catalog({ types: ["ask","text","if","image","video"] })   # 102 ms
→ tool: search_workspace_resources({ kinds: ["playbook"] })                 # 123 ms
→ tool: check_changes({ ops: [ /* 9 ops */ ] })                             #  92 ms
→ tool: propose_changes({ ops: [ /* SAME 9 ops regenerated! */ ] })         # 4,165 ms

# Turn 2: Human clicks Apply (6,448 ms)
→ POST /assistant { type: "tool-propose_changes", output: { approved: true } }
← /live SSE broadcast: { kind: "edit", seq: 2, ops: [node.put, edge.put] }`,
  },
  chattyMcp: {
    title: 'Naive Graph-Mutation MCP (the trap to avoid)',
    meta: '27+ draft verbs in tool schema · brittle per-edge revision churn',
    code: `# Exposing fine-grained RPC verbs as MCP tools bloats context & round-trips:
workflow.draft_workspaces.create_empty(...)
workflow.draft_workspaces.add_step(revision=1, step_id="ask-brief", ...)
workflow.draft_workspaces.add_step(revision=2, step_id="write-brief", ...)
workflow.draft_workspaces.bind(revision=3, step_id="write-brief", ...)
workflow.draft_workspaces.add_step(revision=4, step_id="is-poster", ...)
workflow.draft_workspaces.branch(revision=5, step_id="is-poster", ...)
workflow.draft_workspaces.set_route(revision=6, ...)
workflow.draft_workspaces.set_step_input_bindings(revision=7, ...)
workflow.draft_workspaces.compile(workspace_id=...)
# Every tiny refactor = 6–12 serial tool calls + revision lock retries`,
  },
  localJson: {
    title: 'Local workflow.json + Compact/Full 2020-12 Schema + Thin Sync',
    meta: '3 sync verbs · compact schema outline · local check -> 42 ms server /validate',
    code: `# 1. Inspect compact node schema (or --verbose for full Draft 2020-12 JSON Schema)
$ dream wf schema image

# 2. Pull graph and edit locally with native write / edit / jq + git diff
$ dream wf pull 4ad54b89 --out workflows/launch.workflow.json
$ git diff --stat workflows/launch.workflow.json

# 3. Two-tier dry-run: local structure/binding check first, then 42 ms live policy check
$ dream wf validate workflows/launch.workflow.json
✓ local ok (0 invalid paths, 0 overlapping outputs) · remote 42 ms · 0 drifted models

# 4. Atomic optimistic-locked push (already supported by PUT /workflows/:id!)
$ dream wf push workflows/launch.workflow.json --revision 2 --publish v2
✓ pushed revision 3 · compiled MCP execution tool: workflow_poster_reel_launch`,
  },
};
