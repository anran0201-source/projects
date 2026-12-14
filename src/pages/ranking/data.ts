/**
 * Task and responses for the prototype, taken from the reference UI's
 * "Solve quadratic equation" task.
 *
 * Changes from the reference data, on purpose:
 * - Trajectory 4 (failed with an execution error) is left out entirely: it has
 *   no answer to judge, so annotators never see it.
 * - Model names are hidden; responses are "Response A/B/C" so brand does not
 *   bias the ranking.
 * - The reference's inline hint in trajectory 3 ("Note: sign error here …") is
 *   removed: it would give the answer away to the annotator.
 */

export type ResponseStep = {
  title: string;
  body: string;
};

export type ToolCall = {
  /** Plain-language summary a teacher can read. */
  summary: string;
  code: string;
  output: string;
};

export type ModelResponse = {
  id: string;
  label: string;
  /** Internal only — never rendered to the annotator. */
  sourceTrajectory: number;
  toolCalls: ToolCall[];
  steps: ResponseStep[];
  finalAnswer: string;
};

export const TASK = {
  breadcrumb: ['Tasks', 'Math Reasoning'],
  title: 'Solve quadratic equation',
  prompt: {
    intro: 'Solve the following equation, showing all working steps clearly:',
    equation: '2x² − 4x − 6 = 0',
    outro:
      'State the method you used, show every step, and verify your answer by substituting the roots back into the equation.',
  },
  /** What the prompt asks for, as a checklist the teacher can hold answers to. */
  goodAnswer: [
    {label: 'Correct roots', detail: 'x = 3 and x = −1'},
    {label: 'Names the method', detail: 'e.g. factoring or the quadratic formula'},
    {label: 'Shows every step', detail: 'no jumps a student could not follow'},
    {label: 'Verifies both roots', detail: 'substitutes each back into the equation'},
  ],
};

export const RESPONSES: ModelResponse[] = [
  {
    id: 'a',
    label: 'Response A',
    sourceTrajectory: 1,
    toolCalls: [
      {
        summary: 'Checked the roots with a calculator before answering',
        code: "import sympy as sp\nx = sp.Symbol('x')\nroots = sp.solve(2*x**2 - 4*x - 6, x)\nprint(roots)",
        output: '[-1, 3]',
      },
    ],
    steps: [],
    finalAnswer: `I'll solve 2x² − 4x − 6 = 0 by factoring.

Step 1: Divide both sides by 2 to simplify.
x² − 2x − 3 = 0

Step 2: Factor the quadratic.
Find two numbers that multiply to −3 and add to −2: that's −3 and +1.
(x − 3)(x + 1) = 0

Step 3: Apply the zero-product property.
x − 3 = 0  →  x = 3
x + 1 = 0  →  x = −1

Step 4: Verify by substitution.
2(3)² − 4(3) − 6 = 18 − 12 − 6 = 0 ✓
2(−1)² − 4(−1) − 6 = 2 + 4 − 6 = 0 ✓

The roots are x = 3 and x = −1.`,
  },
  {
    id: 'b',
    label: 'Response B',
    sourceTrajectory: 2,
    toolCalls: [],
    steps: [],
    finalAnswer: `Using the quadratic formula on 2x² − 4x − 6 = 0:

a=2, b=−4, c=−6

x = (4 ± √(16+48)) / 4 = (4 ± 8) / 4

x = 3 or x = −1`,
  },
  {
    id: 'c',
    label: 'Response C',
    sourceTrajectory: 3,
    toolCalls: [],
    steps: [
      {title: 'Step 1: Write out the equation.', body: '2x² − 4x − 6 = 0'},
      {
        title: "Step 2: I'll use the quadratic formula.",
        body: 'For ax² + bx + c = 0: x = (−b ± √(b²−4ac)) / 2a\nHere a = 2, b = −4, c = −6.',
      },
      {
        title: 'Step 3: Calculate the discriminant.',
        body: 'b² − 4ac = (−4)² − 4(2)(−6) = 16 + 48 = 64',
      },
      {title: 'Step 4: Take the square root.', body: '√64 = 8'},
      {
        title: 'Step 5: Compute both roots.',
        body: 'x = (−(−4) ± 8) / (2·2) = (4 ± 8) / 4',
      },
      {title: 'Step 6: First root.', body: 'x₁ = (4 + 8) / 4 = 12 / 4 = 3'},
      {title: 'Step 7: Second root.', body: 'x₂ = (4 − 8) / 4 = −4 / 4 = −2'},
      {title: 'Step 8: State the answer.', body: 'The roots are x = 3 and x = −2.'},
      {title: 'Step 9: Verify x = 3.', body: '2(9) − 4(3) − 6 = 18 − 12 − 6 = 0 ✓'},
    ],
    finalAnswer: 'The roots are x = 3 and x = −2.',
  },
];

// ── Rating scales ─────────────────────────────────────────────────────────────
// Every point carries an anchor so two teachers mean the same thing by "3".

export const REASONING_SCALE: Record<number, string> = {
  1: 'Unsound — the method is wrong or missing',
  2: 'Major gaps or errors in the working',
  3: 'Right method, but a step is skipped or shaky',
  4: 'Sound, with only a minor slip in rigor',
  5: 'Rigorous and complete',
};

export const CLARITY_SCALE: Record<number, string> = {
  1: 'Confusing — a student could not follow it',
  2: 'Hard to follow; key steps unexplained',
  3: 'Followable with some effort',
  4: 'Clear and well ordered',
  5: 'Clear enough to teach from as-is',
};
