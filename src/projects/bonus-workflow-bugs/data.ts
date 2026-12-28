export type BugSeverity = 'P0' | 'P1' | 'P2';

export type SeverityTag =
  | 'P0 Silent Bypass'
  | 'P1 Split-Brain'
  | 'P1 Authoring Trap'
  | 'P1 Schema Bug'
  | 'P1 Spec Gap'
  | 'P1 Schema Contradiction'
  | 'P2 Graph Consistency'
  | 'P2 Safety / Control Gap';

export interface WireProbe {
  id: string;
  label: string;
  endpoint: string;
  status: string;
  latency: string;
  verdict: 'false-pass' | 'rejected' | 'mismatch' | 'accepted';
  verdictLabel: string;
  request: string;
  response: string;
  expected: string;
}

export interface BugRecord {
  id: string;
  title: string;
  shortTitle: string;
  severity: BugSeverity;
  severityTag: SeverityTag;
  surface: string;
  timing: string;
  summary: string;
  rootCause: string;
  ticketFix: string;
  affectedNodes: string[];
  probes: WireProbe[];
}

export const BUG_RECORDS: readonly BugRecord[] = [
  {
    id: 'BUG-01',
    title: 'Dot-suffixed @step: refs silently bypass ALL validation',
    shortTitle: 'Dot-suffix @step: bypass',
    severity: 'P0',
    severityTag: 'P0 Silent Bypass',
    surface: 'POST /workflows/validate',
    timing: '28–96 ms',
    summary:
      'The @step: reference extractor stops scanning at a period (.). Any dot-suffixed reference on an existing step returns issues: [] — skipping both property-existence checks and the ForEach list-type check.',
    rootCause:
      'Tokenizing @step:<id> halts at `.` instead of consuming the full suffix or rejecting non-slash delimiters. Confirmed because over: "@step:ghost-step.steps" resolves only the prefix and reports "Unresolved reference: @step:ghost-step". Meanwhile slash paths (@step:write-1/steps) are parsed and hard-rejected in 84 ms.',
    ticketFix:
      'Parse @step:<id>([./][^\\s"\'`,)]+)? as one token. Reject unknown dot suffixes with a structured error (or resolve them against outputSchema) and never skip ForEach list-type validation when a suffix is present.',
    affectedNodes: ['foreach', 'text', 'image', 'video'],
    probes: [
      {
        id: 'dot-array-prop',
        label: 'over: @step:write-1.steps',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '96 ms',
        verdict: 'false-pass',
        verdictLabel: 'False Pass (issues: [])',
        request: `{
  "nodes": [
    { "id": "write-1", "type": "text", "config": { "prompt": "List steps", "outputSchema": { "type": "object", "properties": { "steps": { "type": "array", "items": { "type": "string" } } } } } },
    { "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1.steps" } }
  ],
  "edges": []
}`,
        response: `{
  "issues": []
}`,
        expected:
          'Either resolve .steps against write-1 outputSchema and validate array type, or reject dot-indexing with the same path error as /steps.',
      },
      {
        id: 'dot-string-prop',
        label: 'over: @step:write-1.title (string!)',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '30 ms',
        verdict: 'false-pass',
        verdictLabel: 'False Pass (non-list!)',
        request: `{
  "nodes": [
    { "id": "write-1", "type": "text", "config": { "prompt": "Return title", "outputSchema": { "type": "object", "properties": { "title": { "type": "string" } } } } },
    { "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1.title" } }
  ],
  "edges": []
}`,
        response: `{
  "issues": []
}`,
        expected:
          'Reject with ForEach list-type error: .title is a string, not an array.',
      },
      {
        id: 'dot-plain-text',
        label: 'Plain text + .nonexistent',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '29 ms',
        verdict: 'false-pass',
        verdictLabel: 'False Pass (no schema!)',
        request: `{
  "nodes": [
    { "id": "write-1", "type": "text", "config": { "prompt": "Plain markdown, no outputSchema" } },
    { "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1.nonexistent" } }
  ],
  "edges": []
}`,
        response: `{
  "issues": []
}`,
        expected:
          'Reject: write-1 has no outputSchema (plain markdown document) and is not a list-producing step.',
      },
      {
        id: 'dot-item-nonexistent',
        label: 'prompt: @step:item.nonexistent',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '28 ms',
        verdict: 'false-pass',
        verdictLabel: 'False Pass (bad field)',
        request: `{
  "id": "img-1",
  "type": "image",
  "parentId": "loop-1",
  "config": {
    "prompt": "Poster: @step:item.nonexistent",
    "refs": [],
    "count": 1
  }
}`,
        response: `{
  "issues": []
}`,
        expected:
          'Validate .nonexistent against the loop item schema or reject dot notation consistently.',
      },
      {
        id: 'slash-vs-ghost',
        label: 'Proof: /steps vs ghost-step.steps',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '84 ms',
        verdict: 'rejected',
        verdictLabel: 'Caught (proves `.` truncation)',
        request: `// Probe A (slash path):
{ "over": "@step:write-1/steps" }

// Probe B (nonexistent step + dot suffix):
{ "over": "@step:ghost-step.steps" }`,
        response: `// Probe A (84 ms):
"Invalid result path: @step:write-1/steps. Choose a field, shot, or iteration; document properties are not reference paths."

// Probe B (confirms extractor stops at '.'):
"Unresolved reference: @step:ghost-step"`,
        expected:
          'Probe B strips `.steps` before lookup, proving the parser truncates at `.` and never validates anything after the dot on existing steps.',
      },
    ],
  },
  {
    id: 'BUG-02',
    title: 'UI vs. Ask Dream exact symmetry mismatch (Repeat vs. Approve)',
    shortTitle: 'UI vs Ask Dream split-brain',
    severity: 'P1',
    severityTag: 'P1 Split-Brain',
    surface: 'UI Canvas · check_changes · PUT',
    timing: '33 ms (/validate)',
    summary:
      'Repeat (foreach) is on the UI canvas and passes /validate + PUT, yet Ask Dream bans it. Conversely, Approve (approval) is missing from the entire UI, yet Ask Dream can insert it.',
    rootCause:
      'Three separate allowlists drifted: the 12-node backend catalog, the 11-card UI picker (missing approval), and Ask Dream’s check_changes policy (banning only foreach out of 12 nodes).',
    ticketFix:
      'Derive UI step pickers and Ask Dream capability gates from one shared node registry. Add Approve to the UI picker, remove repeat_not_allowed from check_changes, and enforce loop cost caps at execution time (maxCredits).',
    affectedNodes: ['foreach', 'approval'],
    probes: [
      {
        id: 'foreach-banned-in-chat',
        label: 'Ask Dream check_changes (foreach)',
        endpoint: 'Ask Dream check_changes',
        status: 'Rejected',
        latency: 'Server policy',
        verdict: 'rejected',
        verdictLabel: 'Banned (1 of 12 nodes)',
        request: `{
  "op": "add_node",
  "node": { "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1" } }
}`,
        response: `{
  "code": "repeat_not_allowed",
  "message": "Vita Dream does not create, remove or re-aim a Repeat step. Build one item's chain of steps and tell the author to wrap it in a Repeat themselves."
}`,
        expected:
          'Allow authoring foreach in Ask Dream (matching the UI canvas, read_node_catalog, /validate, and PUT).',
      },
      {
        id: 'foreach-put-ok',
        label: 'Direct /validate + PUT (foreach)',
        endpoint: 'POST /workflows/validate · PUT /workflows/:id',
        status: '200 OK',
        latency: '33 ms',
        verdict: 'accepted',
        verdictLabel: 'Accepted (revision: 2)',
        request: `{
  "nodes": [
    { "id": "write-1", "type": "text", "config": { "prompt": "3 taglines", "outputSchema": { "type": "array", "items": { "type": "string" } } } },
    { "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1" } },
    { "id": "img-1", "type": "image", "parentId": "loop-1", "config": { "prompt": "@step:item", "refs": [], "count": 1 } }
  ]
}`,
        response: `// POST /workflows/validate (33 ms):
{ "issues": [] }

// PUT /workflows/:id:
{ "status": 200, "revision": 2 }`,
        expected:
          'Backend engine already validates and persists Repeat + parentId children cleanly.',
      },
      {
        id: 'approval-missing-ui',
        label: 'UI Canvas vs Ask Dream (approval)',
        endpoint: 'Empty Canvas (11 cards) & "+ Add step" dialog',
        status: 'Missing in UI',
        latency: 'DOM audit',
        verdict: 'mismatch',
        verdictLabel: 'UI: NO · Ask Dream: YES',
        request: `// Empty canvas grid & "+ Add step" dialog:
Ask (A), Media (M), Write (T), Image (I), Video (V), Speech (S), Music (U), Transcribe (R), Agent (G), Decide (D), Repeat (L)
// Count: 11 cards — approval is absent`,
        response: `// read_node_catalog & Ask Dream:
12 nodes total — "approval" (Approve) is present in catalog and insertable by Ask Dream, but unreachable in the UI.`,
        expected:
          'Surface Approve in both the empty-canvas grid and "+ Add step" dialog so humans can edit or add approval gates without chat.',
      },
    ],
  },
  {
    id: 'BUG-03',
    title: 'Write ({ steps: [] }) → Repeat mismatch & raw JSON Schema UX',
    shortTitle: 'Write → Repeat array trap',
    severity: 'P1',
    severityTag: 'P1 Authoring Trap',
    surface: 'read_node_catalog · UI · /validate',
    timing: '84–93 ms',
    summary:
      'Standard LLM structured-output object wrappers ({ type: "object", properties: { steps: { type: "array" } } }) are rejected by Repeat, slash indexing (/steps) is forbidden, and the UI’s hidden List toggle fails to persist an empty schema.',
    rootCause:
      'text only exposes raw outputSchema in read_node_catalog (no first-class list mode), while foreach demands a top-level { type: "array" } schema and forbids extracting an array property from an object output.',
    ticketFix:
      'Either support property path extraction in foreach (over: "@step:write-1/steps" when outputSchema proves steps is an array) or expose a first-class outputMode: "document" | "record" | "list" in the catalog and persist default array schemas when clicking List in the UI.',
    affectedNodes: ['text', 'foreach'],
    probes: [
      {
        id: 'object-wrapper-rejected',
        label: 'Object wrapper { steps: [] }',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK (issues)',
        latency: '84 ms',
        verdict: 'rejected',
        verdictLabel: 'Rejected by ForEach',
        request: `{
  "nodes": [
    {
      "id": "write-1",
      "type": "text",
      "config": {
        "prompt": "Return steps",
        "outputSchema": { "type": "object", "properties": { "steps": { "type": "array", "items": { "type": "string" } } } }
      }
    },
    { "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1" } }
  ]
}`,
        response: `"ForEach requires a list. Choose a list-producing step or a multiple-choice answer."
// And trying "@step:write-1/steps" returns:
"Invalid result path: @step:write-1/steps. Choose a field, shot, or iteration; document properties are not reference paths."`,
        expected:
          'Allow referencing array properties on structured object outputs, or clearly document the top-level array requirement in read_node_catalog.',
      },
      {
        id: 'top-level-array-ok',
        label: 'Top-level { type: "array" }',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '93 ms',
        verdict: 'accepted',
        verdictLabel: 'Only passing form',
        request: `{
  "id": "write-1",
  "type": "text",
  "config": {
    "prompt": "Return 3 hooks",
    "outputSchema": { "type": "array", "items": { "type": "string" } }
  }
}`,
        response: `{
  "issues": []
}`,
        expected:
          'Works in 93 ms, but contradicts the UI’s hidden Document | Record | List | Edit as JSON toggle (where clicking List with empty fields does not persist a schema).',
      },
    ],
  },
  {
    id: 'BUG-04',
    title: 'Boolean outputSchema: true / false passes /validate',
    shortTitle: 'Boolean outputSchema pass',
    severity: 'P1',
    severityTag: 'P1 Schema Bug',
    surface: 'POST /workflows/validate',
    timing: '31–33 ms',
    summary:
      'Passing outputSchema: true or outputSchema: false on a text node returns 200 OK with issues: [], even though false rejects every possible LLM output and true is a no-op.',
    rootCause:
      'JSON Schema Draft 2020-12 technically defines boolean schemas (true/false), and read_node_catalog literally describes outputSchema as "Optional JSON Schema object or boolean for the output". The validator accepts booleans while rejecting { type: "bogus" } and strings.',
    ticketFix:
      'Restrict outputSchema to a supported JSON Schema object (type: "object" | "array") and reject boolean schemas with "Use a supported JSON Schema for the structured output."',
    affectedNodes: ['text'],
    probes: [
      {
        id: 'bool-true-false',
        label: 'outputSchema: true / false',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '31–33 ms',
        verdict: 'false-pass',
        verdictLabel: 'False Pass (issues: [])',
        request: `// Probe A:
{ "id": "write-1", "type": "text", "config": { "prompt": "Draft copy", "outputSchema": true } }

// Probe B:
{ "id": "write-1", "type": "text", "config": { "prompt": "Draft copy", "outputSchema": false } }`,
        response: `// Both return 200 OK (31–33 ms):
{ "issues": [] }`,
        expected:
          'Reject boolean outputSchema (especially false, which can never be satisfied at runtime).',
      },
      {
        id: 'bogus-vs-string',
        label: 'Control: { type: "bogus" } / string',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK (issues)',
        latency: '~32 ms',
        verdict: 'rejected',
        verdictLabel: 'Properly Rejected',
        request: `{ "outputSchema": { "type": "bogus" } }
// or:
{ "outputSchema": "string" }`,
        response: `"Use a supported JSON Schema for the structured output."`,
        expected:
          'Apply this exact rejection to boolean true/false values as well.',
      },
    ],
  },
  {
    id: 'BUG-05',
    title: 'Missing edge schema for if (Decide) branches',
    shortTitle: 'Undocumented if edge schema',
    severity: 'P1',
    severityTag: 'P1 Spec Gap',
    surface: 'read_node_catalog · /validate',
    timing: '400 Bad Request',
    summary:
      'read_node_catalog returns node schemas only — zero edge schema. Guessing sourceHandle or branch on an if edge fails with 400 Bad Request (Unrecognized key), while omitting the edge fails with "Connect the Then branch."',
    rootCause:
      'The workflow graph schema specifies node.config per type, but omits the edge object schema and valid branch discriminator keys for conditional routing.',
    ticketFix:
      'Publish the top-level workflow + edge JSON Schema alongside read_node_catalog (including exact discriminator keys and allowed values for Decide Then/Else branches).',
    affectedNodes: ['if'],
    probes: [
      {
        id: 'if-edge-guess',
        label: 'Guessing sourceHandle / branch',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '400 Bad Request',
        latency: 'Immediate',
        verdict: 'rejected',
        verdictLabel: '400 Unrecognized key',
        request: `{
  "edges": [
    { "id": "e1", "source": "decide-1", "target": "img-1", "sourceHandle": "then" }
  ]
}
// Also tested with "branch": "then"`,
        response: `HTTP 400 Bad Request
Unrecognized key(s) in object: 'sourceHandle' / 'branch'`,
        expected:
          'Document the exact edge schema in read_node_catalog so agents and API clients do not have to guess.',
      },
      {
        id: 'if-edge-omitted',
        label: 'Omitting the Then edge',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK (issues)',
        latency: 'Validate',
        verdict: 'rejected',
        verdictLabel: 'Blocked ("Connect the Then branch.")',
        request: `{
  "nodes": [
    { "id": "decide-1", "type": "if", "config": { "condition": "@step:ask-1/channel == 'video'" } }
  ],
  "edges": []
}`,
        response: `"Connect the Then branch."`,
        expected:
          'Include the required edge shape directly in the error hint and catalog schema.',
      },
    ],
  },
  {
    id: 'BUG-06',
    title: 'Self-failing defaults on approval and media',
    shortTitle: 'Self-failing node defaults',
    severity: 'P1',
    severityTag: 'P1 Schema Contradiction',
    surface: 'read_node_catalog · /validate',
    timing: 'Live lookup',
    summary:
      'Both approval and media ship empty-array defaults that immediately fail validation — and approval’s JSON Schema omits minItems: 1 while media’s defaults directly contradict its own minItems: 1 constraint.',
    rootCause:
      'Catalog default templates were written as empty UI placeholders ([]) without enforcing schema parity against /validate rules.',
    ticketFix:
      'Add minItems: 1 to approval.config.approvers in JSON Schema, mark placeholder defaults clearly (or omit invalid defaults), and add a CI test validating every catalog node schema against /validate.',
    affectedNodes: ['approval', 'media'],
    probes: [
      {
        id: 'approval-empty-approvers',
        label: 'approval: defaults.approvers: []',
        endpoint: 'read_node_catalog · POST /workflows/validate',
        status: '200 OK (issues)',
        latency: 'Validate',
        verdict: 'mismatch',
        verdictLabel: 'Schema omits minItems: 1',
        request: `// Catalog ships defaults: { "approvers": [] }
// Schema omits minItems: 1 on approvers
{
  "id": "approve-1",
  "type": "approval",
  "config": { "approvers": [] }
}`,
        response: `"Choose at least one person to approve this step."`,
        expected:
          'JSON Schema must declare minItems: 1 so client-side validators catch empty approvers before hitting /validate.',
      },
      {
        id: 'media-empty-sources',
        label: 'media: defaults.sources: [] + live lookup',
        endpoint: 'read_node_catalog · POST /workflows/validate',
        status: '200 OK (issues)',
        latency: 'Live brand lookup',
        verdict: 'mismatch',
        verdictLabel: 'Contradicts own minItems: 1',
        request: `// Catalog ships defaults: { "sources": [] } despite schema minItems: 1
// With a synthetic asset URI:
{
  "id": "media-1",
  "type": "media",
  "config": { "sources": ["asset:fake-id"] }
}`,
        response: `"Couldn't resolve \\"asset:fake-id\\""`,
        expected:
          'Either allow empty draft defaults in schema or remove self-failing defaults; keep live brand asset resolution documented as a server-side check.',
      },
    ],
  },
  {
    id: 'BUG-07',
    title: 'Inconsistent graph wiring rules when edges: []',
    shortTitle: 'Inconsistent edges: [] rules',
    severity: 'P2',
    severityTag: 'P2 Graph Consistency',
    surface: 'POST /workflows/validate',
    timing: '33 ms',
    summary:
      'transcribe (audio: "@step:s1") and foreach (over: "@step:write-1") both pass /validate with edges: [] (unwired data refs), while approval hard-blocks without an explicit incoming edge.',
    rootCause:
      'Data-reference edges (@step:...) are inferred implicitly for some node types but not others, creating an undocumented split between control edges and data dependencies.',
    ticketFix:
      'Pick one contract and enforce it uniformly: either auto-derive/warn on missing edges for all @step: references, or explicitly document which node types require control-flow edges.',
    affectedNodes: ['transcribe', 'foreach', 'approval'],
    probes: [
      {
        id: 'unwired-data-refs',
        label: 'transcribe & foreach with edges: []',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK',
        latency: '33 ms',
        verdict: 'accepted',
        verdictLabel: 'Passes with edges: []',
        request: `// Both pass with edges: []:
{ "id": "tr-1", "type": "transcribe", "config": { "audio": "@step:s1" } }
{ "id": "loop-1", "type": "foreach", "config": { "over": "@step:write-1" } }`,
        response: `{
  "issues": []
}`,
        expected:
          'Either emit a warning/error for disconnected @step: producers, or apply the same rule to approval.',
      },
      {
        id: 'approval-requires-edge',
        label: 'approval with edges: []',
        endpoint: 'POST /api/v1/brands/:id/workflows/validate',
        status: '200 OK (issues)',
        latency: 'Validate',
        verdict: 'rejected',
        verdictLabel: 'Hard-blocks without edge',
        request: `{
  "nodes": [
    { "id": "write-1", "type": "text", "config": { "prompt": "Draft" } },
    { "id": "approve-1", "type": "approval", "config": { "approvers": ["user-1"] } }
  ],
  "edges": []
}`,
        response: `Validation error: approval requires an explicit incoming upstream edge.`,
        expected:
          'Align graph connectivity rules across all 12 nodes and document them in the workflow schema.',
      },
    ],
  },
  {
    id: 'BUG-08',
    title: 'Unbounded agent step ({ prompt, model } only) + prose @step: regex trap',
    shortTitle: 'Unbounded agent schema',
    severity: 'P2',
    severityTag: 'P2 Safety / Control Gap',
    surface: 'read_node_catalog · check_changes',
    timing: 'Schema audit',
    summary:
      'The agent node schema sets additionalProperties: false with literally only { prompt, model } — zero fields for tools, playbooks, maxTurns, or credit caps. Separately, prose-embedded @step: regexes even reject TODO comments.',
    rootCause:
      'Agent execution guardrails are omitted from the node config contract, while variable bindings live inside raw prompt strings scanned by regex.',
    ticketFix:
      'Add explicit tools[], playbooks[], maxTurns, and maxCredits bounds to agent.config. Long-term, move @step: references out of prose into structured input bindings (see /workflow-authoring/).',
    affectedNodes: ['agent', 'text', 'foreach'],
    probes: [
      {
        id: 'agent-schema-only',
        label: 'agent schema (read_node_catalog)',
        endpoint: 'read_node_catalog',
        status: 'Schema',
        latency: 'Catalog',
        verdict: 'mismatch',
        verdictLabel: 'Only { prompt, model }',
        request: `// agent config schema from read_node_catalog:
{
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "prompt": { "type": "string" },
    "model": { "type": "string" }
  }
}`,
        response: `No tools allowlist, no playbooks binding, no maxTurns limit, and no maxCredits cap can be declared on an agent step.`,
        expected:
          'Expose bounded execution controls (tools, playbooks, maxTurns, maxCredits) directly in agent.config.',
      },
      {
        id: 'prose-regex-footnote',
        label: 'Footnote: prose TODO comment rejected',
        endpoint: 'Ask Dream check_changes',
        status: 'Rejected',
        latency: 'Validate',
        verdict: 'rejected',
        verdictLabel: 'Regex hits plain-English TODO',
        request: `{
  "prompt": "Write headline (replace with @step:item)"
}`,
        response: `"@step:item is only available inside ForEach"`,
        expected:
          'Separate data bindings from free-text prose so probabilistic LLMs cannot trigger validator errors inside comments or instructions.',
      },
    ],
  },
];

export interface NodeParityRow {
  type: string;
  label: string;
  shortcut: string;
  inUi: boolean;
  inCatalog: boolean;
  askDream: 'Allowed' | 'BANNED';
  validateStatus: string;
  validateTone: 'ok' | 'warn' | 'err';
  quirk: string;
  bugIds: string[];
}

export const NODE_PARITY_ROWS: readonly NodeParityRow[] = [
  {
    type: 'ask',
    label: 'Ask',
    shortcut: 'A',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid',
    validateTone: 'ok',
    quirk: 'fields[] uses { key, question }; rejects name / label / kind / type.',
    bugIds: [],
  },
  {
    type: 'media',
    label: 'Media',
    shortcut: 'M',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Live brand lookup',
    validateTone: 'warn',
    quirk: 'defaults.sources: [] contradicts own minItems: 1; resolves "asset:..." live.',
    bugIds: ['BUG-06'],
  },
  {
    type: 'text',
    label: 'Write',
    shortcut: 'T',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid (bools pass)',
    validateTone: 'warn',
    quirk: 'Raw outputSchema; true/false pass (31–33 ms); UI hides Document/Record/List.',
    bugIds: ['BUG-01', 'BUG-03', 'BUG-04'],
  },
  {
    type: 'image',
    label: 'Image',
    shortcut: 'I',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid',
    validateTone: 'ok',
    quirk: 'required: ["prompt", "refs", "count"]; dot-suffix @step:item.nonexistent passes (28 ms).',
    bugIds: ['BUG-01'],
  },
  {
    type: 'video',
    label: 'Video',
    shortcut: 'V',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid',
    validateTone: 'ok',
    quirk: 'required: ["prompt", "refs"].',
    bugIds: [],
  },
  {
    type: 'speech',
    label: 'Speech',
    shortcut: 'S',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid',
    validateTone: 'ok',
    quirk: '10 TTS models; default google/gemini-3.8-flash-lite-tts.',
    bugIds: [],
  },
  {
    type: 'music',
    label: 'Music',
    shortcut: 'U',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid',
    validateTone: 'ok',
    quirk: '3 Lyria models.',
    bugIds: [],
  },
  {
    type: 'transcribe',
    label: 'Transcribe',
    shortcut: 'R',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid (edges: [])',
    validateTone: 'warn',
    quirk: 'audio: "@step:s1" passes /validate even with edges: [].',
    bugIds: ['BUG-07'],
  },
  {
    type: 'agent',
    label: 'Agent',
    shortcut: 'G',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Valid (unbounded)',
    validateTone: 'warn',
    quirk: '{ prompt, model } only (additionalProperties: false); no tools, playbooks, maxTurns, or credit cap.',
    bugIds: ['BUG-08'],
  },
  {
    type: 'if',
    label: 'Decide',
    shortcut: 'D',
    inUi: true,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Needs Then edge',
    validateTone: 'err',
    quirk: 'Edge schema undocumented; sourceHandle / branch return 400 Unrecognized key.',
    bugIds: ['BUG-05'],
  },
  {
    type: 'approval',
    label: 'Approve',
    shortcut: '—',
    inUi: false,
    inCatalog: true,
    askDream: 'Allowed',
    validateStatus: 'Needs edge + approvers',
    validateTone: 'err',
    quirk: 'Missing from UI 11-card grid & "+ Add step"; schema omits minItems: 1 despite rejecting [].',
    bugIds: ['BUG-02', 'BUG-06', 'BUG-07'],
  },
  {
    type: 'foreach',
    label: 'Repeat',
    shortcut: 'L',
    inUi: true,
    inCatalog: true,
    askDream: 'BANNED',
    validateStatus: 'Valid in 33 ms (edges: [])',
    validateTone: 'err',
    quirk: 'Banned in check_changes (repeat_not_allowed), yet passes /validate + PUT (rev 2); dot-suffixes bypass list check.',
    bugIds: ['BUG-01', 'BUG-02', 'BUG-03', 'BUG-07'],
  },
];
