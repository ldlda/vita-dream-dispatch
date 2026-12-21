export interface WorkflowInputSpec {
  type: 'string' | 'integer';
  required: boolean;
  minLength?: number;
  default?: string | number;
  minimum?: number;
  maximum?: number;
  description: string;
}

export interface WorkflowStepSpec {
  id: string;
  type: 'Ask' | 'Write' | 'Image' | 'Repeat' | 'Voice' | 'Video' | 'Finalize';
  label: string;
  bindsInput?: string;
  countFrom?: string;
  dispatchOp: string | null;
  estCredits: number;
  unitCredits?: number;
}

export interface WorkflowSpec {
  id: 'short_film_preprod' | 'cinematic_color_grade';
  toolName: string;
  oauthScope: string;
  name: string;
  description: string;
  aspectRatio: string;
  baseEstimatedCredits: number;
  defaultMaxCredits: number;
  maxSliderCredits: number;
  inputs: Record<string, WorkflowInputSpec>;
  steps: WorkflowStepSpec[];
}

export const CONTRACT_HASHES: Record<string, string> = {
  generate_image: 'b354f441301f777b',
  generate_video: 'f335055ed51f45d4718ebba5041f7f6bc9b3060fb9212b0d42e74524eb57f490',
  generate_speech: '2a39f635ecc1716e',
  finalize: '23a8fe1e7f4f5b10',
  check_render_status: 'd1a123641fe6a6ac',
  list_gallery_artifacts: '4f3086b50e0c41a6',
};

export const WORKFLOWS: Record<WorkflowSpec['id'], WorkflowSpec> = {
  short_film_preprod: {
    id: 'short_film_preprod',
    toolName: 'workflow_short_film_preprod',
    oauthScope: 'workflows:short_film_preprod:run',
    name: 'Short film pre-production (9:16)',
    description:
      '13-step vertical 9:16 short film pre-production pipeline: script breakdown, character/scene concepts, per-shot keyframes, animated video clips, and voice-over.',
    aspectRatio: '9:16',
    baseEstimatedCredits: 1365,
    defaultMaxCredits: 2000,
    maxSliderCredits: 4000,
    inputs: {
      concept: {
        type: 'string',
        required: true,
        minLength: 5,
        default: 'Rain-soaked Tokyo ramen counter at 3 AM, handheld 35mm anamorphic.',
        description: 'Story premise, genre, and visual tone for the 9:16 short film.',
      },
      characterRef: {
        type: 'string',
        required: false,
        default: 'asset:chef_kenji_v2',
        description:
          'Optional Vita Dream media reference (artifact:<id>, asset:<id>, or upload:<handle>) for lead character consistency.',
      },
      shotCount: {
        type: 'integer',
        required: false,
        default: 4,
        minimum: 1,
        maximum: 8,
        description: 'Number of storyboard shots to render and animate.',
      },
      voiceStyle: {
        type: 'string',
        required: false,
        default: 'cinematic narrator',
        description: 'Voice-over delivery style and pacing.',
      },
    },
    steps: [
      {
        id: 'ask_concept',
        type: 'Ask',
        label: 'Collect story concept and visual tone',
        bindsInput: 'concept',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'ask_refs',
        type: 'Ask',
        label: 'Collect optional character reference',
        bindsInput: 'characterRef',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'write_treatment',
        type: 'Write',
        label: 'Expand concept into 9:16 beat sheet',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'write_shotlist',
        type: 'Write',
        label: 'Break treatment into numbered shot list',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'image_styleframe',
        type: 'Image',
        label: 'Render master 9:16 look-dev styleframe',
        dispatchOp: 'generate_image',
        estCredits: 45,
      },
      {
        id: 'image_character_sheet',
        type: 'Image',
        label: 'Render character consistency sheet',
        dispatchOp: 'generate_image',
        estCredits: 45,
      },
      {
        id: 'repeat_keyframes',
        type: 'Repeat',
        label: 'Render per-shot 9:16 keyframe stills',
        countFrom: 'shotCount',
        dispatchOp: 'generate_image',
        estCredits: 180,
        unitCredits: 45,
      },
      {
        id: 'write_motion_prompts',
        type: 'Write',
        label: 'Author camera and motion direction per shot',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'repeat_clips',
        type: 'Repeat',
        label: 'Animate keyframes into 9:16 video clips',
        countFrom: 'shotCount',
        dispatchOp: 'generate_video',
        estCredits: 960,
        unitCredits: 240,
      },
      {
        id: 'write_narration',
        type: 'Write',
        label: 'Write timed voice-over script',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'voice_narration',
        type: 'Voice',
        label: 'Synthesize narration voice-over (MP3)',
        dispatchOp: 'generate_speech',
        estCredits: 35,
      },
      {
        id: 'image_poster',
        type: 'Image',
        label: 'Render 9:16 key art poster',
        dispatchOp: 'generate_image',
        estCredits: 45,
      },
      {
        id: 'finalize_bundle',
        type: 'Finalize',
        label: 'Finalize pre-production deliverables to brand library',
        dispatchOp: 'finalize',
        estCredits: 55,
      },
    ],
  },
  cinematic_color_grade: {
    id: 'cinematic_color_grade',
    toolName: 'workflow_cinematic_color_grade',
    oauthScope: 'workflows:cinematic_color_grade:run',
    name: 'Cinematic Video Color Grading',
    description:
      '2-step adaptive cinematic color grading pipeline for an existing Vita Dream video reference.',
    aspectRatio: '16:9',
    baseEstimatedCredits: 4200,
    defaultMaxCredits: 5000,
    maxSliderCredits: 6000,
    inputs: {
      sourceVideoRef: {
        type: 'string',
        required: true,
        minLength: 3,
        default: 'artifact:demo_clip_01',
        description:
          'Source video reference in Vita Dream (artifact:<id>, asset:<id>, or upload:<handle>).',
      },
      colorGradingStyle: {
        type: 'string',
        required: true,
        minLength: 3,
        default: 'Teal & Orange Kodak 2383',
        description:
          "Target cinematic color grade style (e.g. 'Teal & Orange Kodak 2383', 'Warm 35mm Film Noir', 'Bleach Bypass').",
      },
      aspectRatio: {
        type: 'string',
        required: false,
        default: '16:9',
        description: 'Output aspect ratio (e.g. 16:9, 9:16, 2.39:1).',
      },
    },
    steps: [
      {
        id: 'ask_grade_inputs',
        type: 'Ask',
        label: 'Collect source video ref and target color grading style',
        bindsInput: 'sourceVideoRef,colorGradingStyle',
        dispatchOp: null,
        estCredits: 0,
      },
      {
        id: 'video_adaptive_grade',
        type: 'Video',
        label: 'Apply adaptive cinematic color grade',
        dispatchOp: 'generate_video',
        estCredits: 4200,
      },
    ],
  },
};

export interface LiveTraceMetric {
  check: string;
  result: string;
  latency: string;
  note: string;
}

export const LIVE_SMOKE_TEST = {
  bridge: 'dispatch_bridge.py',
  upstream: 'https://dream.vita.day/api/mcp',
  timestampUtc: '2026-12-21T10:32:04Z',
  cfRay: 'a6d638835f4662dc-SIN',
  metrics: [
    {
      check: 'initialize',
      result: '200 OK',
      latency: '65.13 ms',
      note: 'Connected to dream.vita.day/api/mcp',
    },
    {
      check: 'prompts/list',
      result: '0 prompts',
      latency: '0.07 ms',
      note: 'Avoids 40,000 ms upstream hang before -32601',
    },
    {
      check: 'tools/list',
      result: '18 direct tools',
      latency: '86.83 ms',
      note: '16 flat operations plus 2 compiled workflows',
    },
    {
      check: 'workflow_credit_guard_block',
      result: 'Blocked (4,200 saved)',
      latency: '0.08 ms',
      note: 'Stopped cinematic_color_grade at maxCredits = 1,000',
    },
    {
      check: 'live_list_gallery_artifacts',
      result: '200 OK + headlessFallback',
      latency: '66.55 ms',
      note: 'cf-ray a6d638835f4662dc-SIN, 1 attempt',
    },
  ] as LiveTraceMetric[],
};

export interface FieldEvidenceItem {
  signal: string;
  observed: string;
  whyItMatters: string;
  sourceFile: string;
}

export const FIELD_EVIDENCE: FieldEvidenceItem[] = [
  {
    signal: 'Zero workflow surface on the wire',
    observed:
      '0 mentions of "workflow" across init.json, tools.json, operations.json (57.2 KB, 16 operations), and mcp-app.html (195 KB).',
    whyItMatters:
      'External agents cannot invoke Dream’s highest-leverage studio pipelines today — they can only poke individual render primitives one by one.',
    sourceFile: 'mcp-probe/operations.json',
  },
  {
    signal: 'Core studio actions locked behind the iframe',
    observed:
      '3 of 6 exposed MCP tools (upload_image, unkeep, decide_connector_action) set visibility: ["app"].',
    whyItMatters:
      'Any non-widget host — Claude Code, Cursor, Slack bots, n8n, or CI scripts — hits a dead end the moment a workflow needs an upload or approval.',
    sourceFile: 'mcp-probe/tools.json',
  },
  {
    signal: 'Cloudflare WAF blocks RFC 8252 loopback OAuth',
    observed:
      'Dynamic Client Registration returns 403 Forbidden for localhost / 127.0.0.1 redirect URIs and Python urllib user agents, while https:// redirects return 201 Created.',
    whyItMatters:
      'Local CLI and IDE MCP clients follow RFC 8252 loopback callbacks by default; blocking them silently breaks developer onboarding.',
    sourceFile: 'mcp-probe/oauth-pr.json',
  },
  {
    signal: 'Cold-start stalls and a 40s prompts/list hang',
    observed:
      'Warm calls respond in 60–93 ms, while cold starts stalled at 24.5 s, 47.3 s, and 60.0 s (504). Unimplemented prompts/list hung 40.0 s before returning -32601.',
    whyItMatters:
      'Multi-step agent loops time out unless workflows compile into one server-side async job handle with idempotent retries.',
    sourceFile: 'shim/live_test_output.json',
  },
  {
    signal: 'Blanket OAuth consent for read and render calls',
    observed:
      'A single mcp scope prompts users to grant "Manage members, billing or settings" even though 0 of 16 operations touch billing, members, or workspace settings.',
    whyItMatters:
      'Studios will not hand an external agent blanket workspace admin consent just to trigger a color grade. Compiled workflows enable per-workflow, spend-capped grants.',
    sourceFile: 'mcp-probe/oauth-as.json',
  },
];
