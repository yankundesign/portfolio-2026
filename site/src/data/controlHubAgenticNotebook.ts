import type { Board, Chapter } from './notebookCase';
import { credits as v3Credits } from './controlHubAgenticContent';

/**
 * Control Hub Workflows (was Control Hub Agentic; renamed 2026-11-12) — v5
 * content, for the notebook layout (ControlHubAgenticNotebook.tsx).
 *
 * The story follows the December 2026 deck: the task, how we got there, a
 * workflow run from the Assistant, the builder, the outcome, the lessons.
 * Half the words of v4 and four times the screens: the spec frames from the
 * Workflows file, exported and cropped, never redrawn. The prototype it was
 * built from is 03-prototype-explore/workflows-case-v5/.
 *
 * Words: the deck's titles and speaker notes, and v4's lines, shortened.
 * Lines marked DRAFT are stand-ins written while building the page; they
 * are for Yankun to rewrite. The v3 page (controlHubAgenticContent.ts) stays
 * at ?v=3.
 *
 * Status rule (unchanged): Workflows is never presented as shipped. Status
 * reads "In development".
 */

export type { Board, BoardScreen, Chapter } from './notebookCase';

const IMG = '/images/control-hub-agentic';

/** The tag on the two early recordings: the reader must not take them for the final design. */
const EARLY = 'Early concept · not the final design';

export const header = {
  title: { roman: 'Control Hub', italic: 'Workflows' },
  subtitle: 'A north star for agentic AI, found by prototyping.',
  facts: [
    { label: 'Role', value: 'Product designer' },
    { label: 'Product', value: 'Cisco Webex' },
    { label: 'Year', value: '2026' },
    { label: 'Status', value: 'In development' },
  ],
  hero: {
    screens: [
      {
        kind: 'video',
        src: `${IMG}/run-full.mp4`,
        poster: `${IMG}/run-full-poster.png`,
        size: [1846, 1114],
        alt: 'Silent recording of the full run: the admin opens the Assistant, picks the Clone device settings workflow, chooses ATA-1 and ATA-2, reviews the four-step plan, runs it, watches each step complete, and reads the summary.',
      },
    ],
    caption: 'Where it ended up · my design, in development',
  } satisfies Board,
} as const;

export const glance = [
  { label: 'The task', text: 'Clone one phone adapter’s setup to another. By hand, that’s twelve screens.' },
  { label: 'My call', text: 'Not an agent. Steps the admin can check.' },
  { label: 'Where it landed', text: 'Demoed at Cisco Live and WebexOne. It’s in development now.' },
] as const;

export const chapters: readonly Chapter[] = [
  { id: 'task', n: '01', word: 'The task', claim: 'Admins think in tasks. Control Hub is built around settings.' },
  { id: 'path', n: '02', word: 'How we got there', claim: 'Explore, turn, build.' },
  { id: 'run', n: '03', word: 'Running a workflow', claim: 'One ticket, start to finish.' },
  { id: 'builder', n: '04', word: 'The builder', claim: 'Built once. Run the same way every time.' },
  { id: 'outcome', n: '05', word: 'Outcome', claim: 'The output wasn’t my screens. It was a direction the team adopted.' },
  { id: 'lessons', n: '06', word: 'Lessons' },
];

/* ---- A board whose picture changes over a strip of its steps ---------- */

export interface SequenceFrame {
  src: string;
  alt: string;
  /** The step this picture belongs to. A step may hold more than one. */
  step: number;
}

export interface Sequence {
  frames: readonly SequenceFrame[];
  /** Every frame's own pixels: one size for the whole sequence. */
  size: readonly [number, number];
  /** The captures' pixel density (2 for the spec exports). */
  density?: number;
  steps: readonly string[];
  /** A mono numeral over each step's words. */
  numbered?: boolean;
  /** How long a picture stays up, in ms. */
  dwell: number;
  /** Names the sequence for screen readers. */
  label: string;
  caption?: string;
}

/* ---- 01 The task ------------------------------------------------------ */

export const task = {
  lede: 'There was no spec. My part was to make the idea concrete enough for the team to decide what to build.',
  ticketLabel: 'The ticket · Francis, a Firefighter in our research',
  ticket: 'Clone device ATA-1 to ATA-2, make sure all the ATA-1’s configuration is copied over to ATA-2.',
  cost: 'It sounds like one click. It isn’t: twelve screens, four stops, done between interruptions.',
  /* The task by hand: twelve screens from one device to the other. The four
     stops are the 1st, 4th, 7th and 12th, as in the deck's drawing. */
  journey: {
    label: 'The task by hand: twelve screens from ATA-1 to ATA-2, with four stops.',
    from: 'ATA-1',
    to: 'ATA-2',
    stops: [
      { at: 0, word: 'Where does each setting live?' },
      { at: 3, word: 'Copy it field by field' },
      { at: 6, word: 'What else depends on it?' },
      { at: 11, word: 'Did I get everything?' },
    ],
  },
} as const;

/* ---- 02 How we got there ---------------------------------------------- */

export const path = {
  lede: 'Each one answered a question the team could decide on.',
  studio: {
    kicker: '01 · Explore',
    title: 'Easy to start, easy to watch',
    text: '“Agentic AI in Control Hub” meant something different to everyone. So I built an agent studio in code, learning to prototype with Cursor as I went, for the team to click through and point at. We took this version into research.',
    board: {
      screens: [
        {
          kind: 'video',
          src: `${IMG}/p02-agent-studio.mp4`,
          poster: `${IMG}/p02-agent-studio-poster.png`,
          size: [1858, 1118],
          flag: EARLY,
          alt: 'Silent recording of the agent studio: the agents list, a simplified agent overview, then a split view with the agent’s chat on the left and its progress on the right, ending on Approve and apply.',
        },
      ],
      caption: 'The agent studio · tested with admins',
    } satisfies Board,
  },
  research: {
    kicker: '02 · Research',
    phrase: 'Admins treat AI like an intern. It has to prove it can do the work.',
    text: 'This finding turned the work.',
    /* Earned in order: each one stands a step above the last. */
    earnedLabel: 'What the AI has to earn, in order',
    earned: ['See the plan', 'See the work', 'Trust over time'],
    firstTitle: 'The first tasks: low risk, high impact',
    firstTasks: 'Clone users and devices · Create a user · Onboard a device · Copy location settings · Map out dependencies',
  },
  planFirst: {
    kicker: '03 · Explore',
    title: 'The agent shows its plan first, inside the Assistant',
    text: 'One Assistant, so admins never wonder which to ask. I built it on Control Hub’s real front-end code. This interaction lasted to the end.',
    board: {
      screens: [
        {
          kind: 'video',
          src: `${IMG}/p03-plan-in-assistant.mp4`,
          poster: `${IMG}/p03-plan-in-assistant-poster.png`,
          size: [2400, 1470],
          flag: EARLY,
          alt: 'Silent recording: in the Assistant, the agent prepares a six-step clone plan for a new user and asks “Do you want me to implement this plan?” before cloning, then summarizes what changed.',
        },
      ],
      caption: 'The admin approves before action · my design',
    } satisfies Board,
  },
  pause: {
    phrase: 'Should we pause?',
    kicker: '04 · The PM asked',
    title: 'I didn’t argue in the abstract. I answered with a model.',
    text: 'Cloud Control, the platform above Control Hub, was building its own Agent Builder. Our agent work looked redundant. How an admin asks, checks and approves was still ours.',
  },
  /* The model: an agent, dropped; a workflow, kept. */
  model: {
    label: 'The model: an agent, where the agent decides, was dropped. A workflow, with steps the admin reviews, was kept.',
    dropped: { name: 'An agent', flow: ['Goal', 'Agent decides', 'Outcome'] },
    kept: { name: 'A workflow', flow: ['Instruction', 'Inputs', 'Steps', 'Review'] },
  },
  call: {
    kicker: 'My call',
    title: 'Not an agent. Steps the admin can check.',
    text: 'A skill is instructions the AI interprets. Run it twice and it can take two different paths. That’s fine for an answer. It isn’t fine for a change to someone’s phone line.',
    tradeoff: 'Admins give up full autonomy. That’s fine for now; they’re still learning what AI can do.',
  },
} as const;

/* ---- 03 Running a workflow -------------------------------------------- */

export const run = {
  lede: 'Francis picks the workflow and names the two phones. He approves, it runs, he gets the result.',
  whole: {
    label: 'The run, step by step',
    size: [2444, 1652],
    density: 2,
    dwell: 3600,
    numbered: true,
    steps: ['Pick', 'Name the phones', 'Approve', 'Done'],
    frames: [
      { step: 0, src: `${IMG}/seq-1-pick.png`, alt: 'The Assistant window. The plus menu is open on Workflow, with a search box and five workflows: Compare configuration, Clone user settings, Clone device settings, Map out dependency, List inactive devices.' },
      { step: 1, src: `${IMG}/seq-2-name.png`, alt: 'The Assistant asks for the source and destination devices: a card titled Select the devices, with Copy from and Copy to, and Next.' },
      { step: 2, src: `${IMG}/seq-3-plan.png`, alt: 'The plan: “I’ll copy supported settings from ATA-1 to ATA-2”, four numbered steps, the workflow details, and Run workflow.' },
      { step: 3, src: `${IMG}/seq-4-run.png`, alt: 'The run: “I’m copying settings from ATA-1 to ATA-2. You can follow each step below.” Step one is in progress; Stop workflow is under the steps.' },
      { step: 3, src: `${IMG}/seq-5-result.png`, alt: 'The result: “Done. ATA-2 now matches ATA-1 for all 6 supported settings.” A summary card lists each change with its previous and applied value.' },
    ],
    caption: 'Point at a step to hold it · my design, in development · sample data',
  } satisfies Sequence,
  brief: {
    kicker: 'The brief I set myself',
    title: 'If admins treat AI like an intern, design it like a good one.',
    label: 'The four things a good one does',
  },
  find: {
    id: 'find',
    stop: 'Easy to find',
    line: 'Easy to find.',
    text: 'He picks from the plus menu, or asks in plain words.',
    ways: {
      label: 'Three ways to start a workflow',
      size: [960, 470],
      dwell: 3200,
      /* DRAFT: the three step words. */
      steps: ['The plus menu', 'In plain words', 'A suggestion'],
      frames: [
        { step: 0, src: `${IMG}/way-menu.png`, alt: 'The overview’s Ask box with the plus menu open on Workflow: a search field and the five workflows.' },
        { step: 1, src: `${IMG}/way-typed.png`, alt: 'The Ask box with “Run clone user settings workflow” typed in.' },
        { step: 2, src: `${IMG}/way-suggest.png`, alt: 'Automate with Workflows, open under the Ask box: Copy settings to a new user, Set up a similar device, Create a workflow for a recurring task, Schedule a configuration check.' },
      ],
    } satisfies Sequence,
  },
  plan: {
    id: 'plan',
    stop: 'Shows the plan first',
    line: 'Shows the plan first.',
    text: 'It says what will change. And what won’t. Nothing changes until he approves.',
    tradeoff: 'Approval adds a step. That’s on purpose: the pause keeps the admin in control.',
    closeup: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/plan-closeup.png`,
          size: [2290, 1130],
          density: 2,
          pins: [{ y: 10 }, { y: 45 }, { y: 80.5 }],
          alt: 'The plan, up close. “I’ll copy supported settings from ATA-1 to ATA-2, replacing the matching settings on ATA-2. Its name, MAC address, phone numbers, and line assignments will stay the same. Review the workflow, then run it when you’re ready.” A card, Clone device settings, 4 steps: Read settings from ATA-1, Check ATA-2 compatibility, Copy settings to ATA-2, Verify settings on ATA-2. Workflow details: copy from ATA-1, copy to ATA-2. “The destination keeps its device name, MAC address, phone numbers, and line assignments.” One button: Run workflow.',
        },
      ],
    } satisfies Board,
    /* DRAFT: "Four steps". */
    notes: ['What will change', 'Four steps', 'And what won’t'],
    intake: {
      label: 'Naming the two users, before the plan',
      size: [840, 372],
      dwell: 3000,
      /* DRAFT: the three step words, and the caption's first half. */
      steps: ['Type to find', 'The source can’t be the destination', 'Required, in its own words'],
      frames: [
        { step: 0, src: `${IMG}/intake-find.png`, alt: 'Select the users: “Angela” typed into Copy from; Copy to is empty.' },
        { step: 1, src: `${IMG}/intake-exclude.png`, alt: 'Copy from is Angela Diaz; “Angela” is typed into Copy to.' },
        { step: 2, src: `${IMG}/intake-required.png`, alt: 'Copy from is outlined in red: “Select the user to copy settings from.”' },
      ],
      caption: 'Before the plan, the two names · shown on Clone user settings',
    } satisfies Sequence,
  },
  same: {
    id: 'same',
    stop: 'Behaves the same every time',
    line: 'Behaves the same every time.',
    text: 'Every step shown as it happens. He can stop it at any point.',
    steps: {
      label: 'The four steps of a run',
      size: [816, 424],
      dwell: 2200,
      steps: ['Read', 'Check', 'Copy', 'Verify'],
      frames: [
        { step: 0, src: `${IMG}/run-1.png`, alt: 'Clone user settings: step 1, Read both calling profiles, in progress; steps 2 to 4 not started. Stop workflow.' },
        { step: 1, src: `${IMG}/run-2.png`, alt: 'Step 1 complete; step 2, Check destination compatibility, in progress.' },
        { step: 2, src: `${IMG}/run-3.png`, alt: 'Steps 1 and 2 complete; step 3, Copy supported settings, in progress.' },
        { step: 3, src: `${IMG}/run-4.png`, alt: 'Steps 1 to 3 complete; step 4, Verify destination settings, in progress.' },
        { step: 3, src: `${IMG}/run-c.png`, alt: 'All four steps complete. The button reads Workflow complete.' },
      ],
      caption: 'Three steps read and one writes',
    } satisfies Sequence,
  },
  work: {
    id: 'work',
    stop: 'Shows its work',
    line: 'Shows its work.',
    text: 'It ends with proof. He doesn’t open the phone’s page to check.',
    widget: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/result-widget.png`,
          size: [1600, 1330],
          density: 2,
          cutout: true,
          pins: [{ y: 18.8 }, { y: 36.5 }],
          alt: 'The whole summary card. ATA-2, Cisco ATA 192, “6 settings applied and verified”, copied from ATA-1. Changes applied, previous value to applied value. Fax and signaling, 2 changes: Fax mode, Pass-through to T.38; DTMF method, In-band to RFC 2833. Audio, 4 changes: Echo cancellation, Disabled to Enabled; Jitter buffer, Fixed to Adaptive; Input gain, -3 dB to 0 dB; Output gain, -3 dB to 0 dB. At the foot: “Device identity and line assignments kept unchanged.” and a button, View ATA-2.',
        },
      ],
    } satisfies Board,
    notes: ['Applied and verified', 'The old value, and the new one'],
  },
  record: {
    title: 'And it leaves a record, where admins already look.',
    text: 'I dropped a separate Agent Activity view: AI changes go into the audit log admins already use, each marked as made with AI.',
    log: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/audit-runs.png`,
          size: [1920, 1080],
          alt: 'Control Hub’s AI agents page, Audit log tab: a list of runs (Clone user settings: Copy supported settings; Cloned Bobby Jones to create Justin Thomas; Onboarded 12 devices at Richardson Huddle; and more), each typed Simulation, Action or Read-only. The first is open in a drawer on the right.',
        },
      ],
      caption: 'The audit log · prototype · sample data',
    } satisfies Board,
    entry: {
      side: 15,
      screens: [
        {
          kind: 'image',
          src: `${IMG}/audit-drawer.png`,
          size: [1600, 2048],
          density: 2,
          pins: [{ y: 34 }, { y: 47 }, { y: 91 }],
          alt: 'The entry, open: Clone user settings: Copy supported settings, Passed, with View thread and Roll back. Requester, started, completed. Plan and execution: the plan snapshot, a decision log, the four execution steps each with its result, and the impact. Resources and validation: the affected resource, before and after, validation. Rollback and audit: Rollback, not available, with the reason.',
        },
      ],
    } satisfies Board,
    /* DRAFT: "Whether it can be rolled back". */
    notes: ['The plan he approved', 'Each step’s result', 'Whether it can be rolled back'],
  },
} as const;

/** The brief's four, in order: each is a stop on the brief's line and a part of the chapter. */
export const briefStops = [run.find, run.plan, run.same, run.work].map((b) => ({ id: b.id, word: b.stop }));

/* ---- 04 The builder ---------------------------------------------------- */

export const builder = {
  lede: 'This is where workflows are made. The Assistant is where they run.',
  list: {
    screens: [
      {
        kind: 'image',
        src: `${IMG}/fd-list.png`,
        size: [1920, 1080],
        alt: 'The Workflows page in Control Hub, under AI management: five draft workflows (Clone device settings, Clone user settings, Compare configuration, List inactive devices, Map out dependency), each with its scope, and an owner that is either Cisco-owned or an admin. Import workflow, Create workflow.',
      },
    ],
    caption: 'The Workflows page · my design, in development',
  } satisfies Board,
  templates: {
    title: 'Each template is a drawing of its flow.',
    covers: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/template-covers.png`,
          size: [1840, 250],
          cutout: true,
          alt: 'Four template covers, each a small drawing of its flow. Clone user settings: Read, Check, then Copy and Verify, with a blocked path. Compare user calling settings: Source user and Destination into Compare. Review user calling settings: a user profile into Review. Check user compatibility: Read, a condition, then Ready or Blocked.',
        },
      ],
      tone: 'paper',
    } satisfies Board,
    gallery: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/fd-gallery.png`,
          size: [1920, 1080],
          label: 'Choose a template',
          alt: 'Workflow Designer, Choose a template: search, filters for user management and calling, and the four template cards, each with its inputs, Preview and Use template.',
        },
        {
          kind: 'image',
          src: `${IMG}/fd-preview.png`,
          size: [1920, 1080],
          label: 'Preview it',
          alt: 'Template preview for Clone user settings: its drawing, six steps listed, its run-time inputs, and what stays with each user. Close, Use template.',
        },
      ],
    } satisfies Board,
  },
  canvas: {
    title: 'A builder Webex already had, redesigned for Control Hub.',
    text: 'Blocks, one per step, in words admins use.',
    building: {
      label: 'Building a workflow on the canvas',
      size: [1920, 1080],
      dwell: 3600,
      /* DRAFT: the first three step words. */
      steps: ['Pick an activity', 'Connect it', 'Find a step', 'Errors point to the block that caused them'],
      frames: [
        { step: 0, src: `${IMG}/fd-select.png`, alt: 'The builder, editing Clone user settings: the activity library on the left (AI prompt; user management: Create user, Get user, Update user, Get user settings, Check compatibility, Copy user settings, Verify settings; search; devices), the canvas, and Copy supported settings open in the inspector on the right.' },
        { step: 1, src: `${IMG}/fd-connect.png`, alt: 'A link being drawn from the condition’s True port to Copy supported settings.' },
        { step: 2, src: `${IMG}/fd-find.png`, alt: 'Search flow, with “copy” typed: four matching steps listed under the field, and the canvas centred on Copy supported settings.' },
        { step: 3, src: `${IMG}/fd-validate.png`, alt: 'Errors and recommendations: 1 error. “Copy supported settings: Destination user is required.” The block is outlined in red on the canvas, and the field is marked in the inspector.' },
      ],
      caption: 'Building Clone user settings · on the Webex Flow Designer foundation',
    } satisfies Sequence,
    inspector: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/fd-inspector.png`,
          size: [2416, 960],
          cutout: true,
          alt: 'Five inspector panels side by side: the workflow’s own properties (description, diagram settings, inputs and variables); Copy supported settings; the same with a missing destination user marked in red; an AI prompt with instructions, a response format and Try with sample data; and the panel scrolled to its settings.',
        },
      ],
      caption: 'The inspector, five ways',
    } satisfies Board,
    published: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/fd-published.png`,
          size: [1920, 1080],
          alt: 'The workflow, published: Edit is off and marked Read-only, the whole graph fits the canvas, and Errors and recommendations reads “Validation passed. This workflow is ready to publish”, with two recommendations to connect an error path.',
        },
      ],
      caption: 'Published · read-only',
    } satisfies Board,
  },
  block: {
    title: 'The original names the engine’s function. Mine names the admin’s action.',
    text: 'It matters because these are the words he reads in the plan, before he approves.',
    compare: {
      gap: 0.2,
      screens: [
        {
          kind: 'image',
          src: `${IMG}/block-stock.png`,
          size: [364, 452],
          density: 2,
          cutout: true,
          label: 'Webex Flow Designer · stock',
          weight: 21,
          alt: 'Flow Designer’s stock activity: CPADetection, CPA Detection, “No description defined”, and three error ports: No-Input Timeout, Unmatched Entry, Undefined Error.',
        },
        {
          kind: 'image',
          src: `${IMG}/block-mine.png`,
          size: [690, 680],
          density: 2,
          cutout: true,
          label: 'Control Hub · mine',
          weight: 40,
          pins: [{ y: 9 }, { y: 29.5 }, { y: 11.5, side: 'right' }],
          alt: 'My Control Hub block: Copy supported settings, Copy user settings, tagged WRITE. “Copy 8 supported calling settings while preserving identity and personal voicemail details.” Settings: 8 selected. Ready to run. A Success port, and under Error handling, an Error port.',
        },
      ],
    } satisfies Board,
    notes: ['Names the admin’s action', 'Says what the step will do', 'Marks whether it reads or writes'],
  },
  types: {
    title: 'Eleven block types, one grammar.',
    board: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/fd-types.png`,
          size: [3696, 1288],
          density: 2,
          cutout: true,
          alt: 'Eleven block types in two rows: Start Flow (trigger), Read both calling profiles, Check destination compatibility, Check compatibility result (condition), Copy supported settings, Verify destination settings; Summarize copied settings, Explain compatibility issue, AI prompt, End Flow, OnWorkflowError (event handler). Each has its title, its kind, one line on what it does, its inputs or outputs, and its ports.',
        },
      ],
      tone: 'paper',
      /* the export's own ground */
      fill: '#f2f0e9',
    } satisfies Board,
  },
  states: {
    title: 'The boundary between reading and changing.',
    board: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/fd-states.png`,
          size: [3472, 2158],
          density: 2,
          cutout: true,
          alt: 'Copy supported settings, tagged WRITE, in seven states. Default, ready to run. Selected, outlined in blue, ready to configure. Missing a setting, outlined in red: “Choose at least one setting.” Running: “Copying selected settings…”. Done: “5 copied · 3 already matched”, the success port lit. Failed, outlined in red: “Permission denied · review access”, the error port lit. Blocked: “Compatibility check must pass.” A key: READ, inspect only; WRITE, changes configuration; input from the previous step, success output to the next step, error output to the recovery path.',
        },
      ],
      caption: 'One block, seven states',
      tone: 'paper',
      /* the export's own ground */
      fill: '#f2f0e9',
    } satisfies Board,
  },
  surfaces: {
    title: 'One step, three surfaces.',
    text: 'Use the same activity label in the plan, timeline, and audit.',
    board: {
      screens: [
        {
          kind: 'image',
          src: `${IMG}/fd-surfaces.png`,
          size: [1920, 838],
          cutout: true,
          alt: 'Copy supported settings on three surfaces. Workflow Designer: the block on the canvas. Assistant plan: step 3 of 4 in the plan card. Audit log: line 3 of the execution steps, “5 settings copied; 3 already matched”.',
        },
      ],
      tone: 'paper',
    } satisfies Board,
  },
} as const;

/* ---- 05 Outcome, 06 Lessons ------------------------------------------- */

export const outcome = {
  lede: 'How an admin asks, sees the plan, approves, watches it run and gets the result: that’s the layer I designed, and the part that survived every pivot.',
  results: [
    { label: 'Demoed', word: 'Cisco Live', text: 'PMs demoed with the prototype.' },
    { label: 'Demoed', word: 'WebexOne', text: 'We tested the run in the Assistant there, and got good feedback.' },
    { label: 'Beta planned', word: 'Q1 2027', text: 'Engineering and product adopted the builder. It hasn’t shipped, so I can’t show usage.' },
  ],
} as const;

export const lessons = [
  {
    line: 'Prototype to decide.',
    text: 'An idea that meant something different to everyone became something the team could point at, and decide on.',
  },
  {
    line: 'Know what not to build.',
    text: 'Build on the engine that already exists. I built the part only Control Hub needed.',
  },
  {
    line: 'Design the behavior, not just the screens.',
    text: 'When it asks, when it stops, what it records.',
  },
] as const;

/* The v3 line, with what this page no longer shows taken out. */
export const credits = {
  design: 'Interaction model, prototypes, and the Control Hub workflow activities',
  partners: v3Credits.partners,
} as const;
