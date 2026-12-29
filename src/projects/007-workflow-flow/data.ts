import { releaseAssetUrl } from '@/lib/urls';

export interface DefectPin {
  id: string;
  num: number;
  xPct: number;
  yPct: number;
  label: string;
  severity: 'Dead-end' | 'Layout collision' | 'Silent failure' | 'Hidden control';
  detail: string;
  wireEvidence?: string;
}

export interface WalkthroughScreen {
  id: string;
  step: string;
  title: string;
  route: string;
  imageUrl: string;
  imageAlt: string;
  frictionSummary: string;
  pins: DefectPin[];
}

const RELEASE_TAG = 'day-7-workflow-flow-assets';

export const WALKTHROUGH_SCREENS: readonly WalkthroughScreen[] = [
  {
    id: 'home-silo',
    step: 'Step 1',
    title: 'Dream Home traps you in one-off Chat',
    route: '/brands/:id/artifacts',
    imageUrl: releaseAssetUrl(RELEASE_TAG, '01-dream-home.webp'),
    imageAlt:
      'Live screenshot of Vita Dream Home showing Dream, Image, Video, Audio, and Workflow composer tabs with no path to promote a working session into a workflow.',
    frictionSummary:
      'Users iterate in Dream Chat because it works immediately. When a prompt finally nails the output, there is no "Promote to Workflow" bridge — switching to Workflow throws away your working prompt, brand refs, and model choice.',
    pins: [
      {
        id: 'pin-silo',
        num: 1,
        xPct: 50,
        yPct: 24,
        label: 'Cold tab switch from Dream to Workflow',
        severity: 'Dead-end',
        detail:
          'Dream Chat, Workflows, and Playbooks live as separate silos. A session that just produced a winning creative has no one-click action to extract its prompt + refs into a parameterized batch workflow.',
      },
      {
        id: 'pin-ai-ux',
        num: 2,
        xPct: 33,
        yPct: 35,
        label: 'No visual inspection loop for video outputs',
        severity: 'Hidden control',
        detail:
          'Even inside Dream Chat, the native agent cannot watch generated videos directly — it has to shell out to ffmpeg in its bash sandbox to extract still frames just to critique its own render.',
      },
    ],
  },
  {
    id: 'empty-canvas',
    step: 'Step 2',
    title: 'Blank canvas opens clipped and split-brained',
    route: '/brands/:id/workflows/:id',
    imageUrl: releaseAssetUrl(RELEASE_TAG, '02-canvas-empty.webp'),
    imageAlt:
      'Live screenshot of an empty Vita Dream workflow canvas where Files and Ask Dream panels clip the Video card and hide 7 of 11 step cards.',
    frictionSummary:
      'On a standard 1280×800 laptop, Files and Ask Dream immediately claim the right 360px, clipping the 4th card (Video) and pushing 7 of 11 nodes (including Repeat) off-screen. Approve is missing from the UI completely.',
    pins: [
      {
        id: 'pin-clipped',
        num: 3,
        xPct: 65,
        yPct: 60,
        label: 'Right drawers clip Video and hide 7/11 step cards',
        severity: 'Layout collision',
        detail:
          'Files + Ask Dream open expanded by default on top of the horizontal step carousel, hiding Media, Speech, Music, Transcribe, Agent, Decide, and Repeat off the right edge.',
      },
      {
        id: 'pin-missing-approve',
        num: 4,
        xPct: 26,
        yPct: 60,
        label: 'Approve node missing from UI palette',
        severity: 'Hidden control',
        detail:
          'The backend supports 12 node types, but the canvas carousel and + Add step menu only expose 11. Approve (approval) can only be inserted by Ask Dream.',
        wireEvidence: 'read_node_catalog -> 12 nodes | Canvas UI -> 11 cards (approval omitted)',
      },
      {
        id: 'pin-ask-ban',
        num: 5,
        xPct: 83,
        yPct: 76,
        label: 'Ask Dream hard-blocks Repeat (foreach)',
        severity: 'Dead-end',
        detail:
          'Ask Dream invites you to "Describe the output you need", yet its check_changes tool explicitly bans creating or editing Repeat steps — the exact node required for batch creatives.',
        wireEvidence: 'POST /workflows/:id/assistant -> check_changes error: code "repeat_not_allowed"',
      },
    ],
  },
  {
    id: 'write-wall',
    step: 'Step 3',
    title: 'Write hides List schema below the fold and clips Ask Dream',
    route: '/brands/:id/workflows/:id (Write inspector)',
    imageUrl: releaseAssetUrl(RELEASE_TAG, '03-write-inspector.webp'),
    imageAlt:
      'Live screenshot of the Write step inspector floating over the canvas with System prompt pushing Structured output below the fold and Ask Dream suggestion buttons clipped.',
    frictionSummary:
      'To feed a Repeat loop, Write must return a top-level JSON array. Yet Write puts an optional System prompt first, buries Structured output below y=853px, and Ask Dream clips its own 3rd suggestion chip behind the chat box.',
    pins: [
      {
        id: 'pin-sysprompt',
        num: 6,
        xPct: 54,
        yPct: 33,
        label: 'Optional System prompt steals prime vertical space',
        severity: 'Hidden control',
        detail:
          'The inspector opens floating over the node itself with a tall System prompt box above Prompt, pushing Text model and Structured output (Document / Record / List) completely off-screen.',
      },
      {
        id: 'pin-ask-clip',
        num: 7,
        xPct: 84,
        yPct: 83,
        label: 'Ask Dream clips its own suggestion button',
        severity: 'Layout collision',
        detail:
          'Because Files and Ask Dream split one 360px column vertically, Ask Dream runs out of height and slices "Review the steps" right behind its text input.',
      },
    ],
  },
  {
    id: 'repeat-collision',
    step: 'Step 4',
    title: 'Phantom List state, floating collision, and silent credit burn',
    route: '/brands/:id/workflows/:id (Write + Repeat)',
    imageUrl: releaseAssetUrl(RELEASE_TAG, '04-repeat-collision.webp'),
    imageAlt:
      'Live screenshot showing Write still labeled Document after clicking List, left toolbar overlapping Write, and Repeat inspector floating over its own header with Edit as JSON.',
    frictionSummary:
      'Clicking List on Write does not persist an outputSchema until you add a field — the node stays stuck on Document. Adding Repeat floats its inspector over its own card, defaults to manual JSON, and accepts broken dot-paths without warning.',
    pins: [
      {
        id: 'pin-phantom-doc',
        num: 8,
        xPct: 14,
        yPct: 47,
        label: 'Toolbar overlaps Write; card stuck on Document',
        severity: 'Layout collision',
        detail:
          'Even after switching Write to Structured output -> List, the card badge still shows Document (no outputSchema persisted until a field is added), and the floating left toolbar sits directly on top of the badge.',
      },
      {
        id: 'pin-repeat-float',
        num: 9,
        xPct: 54,
        yPct: 27,
        label: 'Floating Repeat inspector covers node + dumps Edit as JSON',
        severity: 'Dead-end',
        detail:
          'Repeat defaults to "A list I write" with an "Edit as JSON" escape hatch instead of auto-detecting the upstream Write step. Worse, typing @step:write-1.nonexistent silently passes validation and burns credits at runtime.',
        wireEvidence: 'POST /workflows/validate (over: "@step:write-1.nonexistent") -> 200 OK { "issues": [] } (29ms)',
      },
    ],
  },
];

export interface RedesignedStep {
  id: string;
  kind: 'write' | 'repeat' | 'image' | 'approve';
  title: string;
  badge: string;
  schemaSummary: string;
  binding?: string;
  estCredits: number;
  guardrail: string;
}

export const PROMOTED_CHAT_PROMPT =
  'Create 3 vertical 9:16 social posters for our winter espresso tonic launch: morning desk, rainy window, and late-night studio.';

export const DEFAULT_LIST_FIELDS = [
  { id: 'scene', name: 'scene', type: 'Text', sample: 'Morning desk with frosted glass' },
  { id: 'headline', name: 'headline', type: 'Text', sample: 'Cold brew meets citrus snap' },
  { id: 'lighting', name: 'lighting', type: 'Text', sample: 'Crisp winter daylight' },
] as const;

export const REDESIGN_METRICS = [
  {
    metric: 'Chat-to-Workflow promotion rate',
    baseline: '0% (no bridge)',
    target: '>= 18% of multi-turn sessions',
  },
  {
    metric: 'Time to first valid Write -> Repeat graph',
    baseline: '6–12 min (or abandoned)',
    target: '< 45 sec (1 click + review)',
  },
  {
    metric: 'Ask Dream Repeat-request failure rate',
    baseline: '100% (repeat_not_allowed)',
    target: '< 2% (schema-validated diffs)',
  },
  {
    metric: 'Wasted runs from broken @step: dot-paths',
    baseline: 'Silent pass -> runtime crash',
    target: '0% (blocked pre-run in < 40ms)',
  },
] as const;
