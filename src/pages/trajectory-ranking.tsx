/**
 * Trajectory ranking — the annotator flow, end to end (v3: pairwise ranking).
 *
 *   1. Rate responses     the task sits above one response at a time; rate it
 *                         before moving on: correct? reasoning 1–5, clarity 1–5
 *   2. Rank & explain     a. Compare: two responses side by side, scores
 *                            hidden. Pick the better one and say why. Pairs
 *                            come from binary insertion, so orders already
 *                            implied by earlier answers are never asked.
 *                         b. Review: the ranking the comparisons produced, with
 *                            ratings revealed. Pairs ranked against the
 *                            teacher's own ratings are flagged for a note —
 *                            the most valuable input, not an error.
 *
 * Responses are shuffled per teacher and lettered in the order shown; model
 * names are never shown. Built on the Astryx form-wizard template.
 */

import {useMemo, useState, type CSSProperties} from 'react';
import {Check, PartyPopper, Pencil, X} from 'lucide-react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Field} from '@astryxdesign/core/Field';
import {FormLayout} from '@astryxdesign/core/FormLayout';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Stack';
import {Step, Stepper} from '@astryxdesign/core/Stepper';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Token} from '@astryxdesign/core/Token';
import {useToast} from '@astryxdesign/core/Toast';
import {RESPONSES, TASK} from './ranking/data';
import {
  EMPTY_RATING,
  MIN_REASON_LENGTH,
  answer,
  findMismatches,
  isRated,
  isSorted,
  maxComparisons,
  nextPair,
  shuffleForTeacher,
  startSorter,
  type Mismatch,
  type Rating,
  type Sorter,
} from './ranking/logic';
import {RatingPanel} from './ranking/RatingPanel';
import {ResponseView, TaskPrompt} from './ranking/ResponseView';

const STEPS = [{label: 'Rate responses'}, {label: 'Rank & explain'}];

const footerZone: CSSProperties = {flexBasis: 0};
const footerActionsZone: CSSProperties = {flexBasis: 0, minWidth: 'fit-content'};

const freshRatings = () =>
  Object.fromEntries(RESPONSES.map(r => [r.id, EMPTY_RATING]));

/** One answered comparison, with the sorter state it was asked from. */
type Comparison = {
  before: Sorter;
  pair: [string, string];
  winner: string;
  note: string;
};

const pairKey = (m: Mismatch) => `${m.above}>${m.below}`;

export default function TrajectoryRankingPage() {
  const showToast = useToast();

  // Shuffled once per teacher (here: per page load / restart).
  const [responses, setResponses] = useState(() => shuffleForTeacher(RESPONSES));
  const labelOf = (id: string) => responses.find(r => r.id === id)?.label ?? id;
  const responseOf = (id: string) => responses.find(r => r.id === id)!;

  const [step, setStep] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Stage 1 — ratings, one response at a time
  const [respIndex, setRespIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, Rating>>(freshRatings);
  const [attemptedIds, setAttemptedIds] = useState<ReadonlySet<string>>(new Set());
  const [isEditingFromReview, setIsEditingFromReview] = useState(false);

  // Stage 2a — pairwise comparisons
  const [sorter, setSorter] = useState<Sorter>(() =>
    startSorter(responses.map(r => r.id)),
  );
  const [history, setHistory] = useState<Comparison[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [triedCompare, setTriedCompare] = useState(false);

  // Stage 2b — review against ratings
  const [mismatchNotes, setMismatchNotes] = useState<Record<string, string>>({});
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);

  // ── Derived ────────────────────────────────────────────────────────────────

  const current = responses[respIndex];
  const isLastResponse = respIndex === responses.length - 1;

  const pair = nextPair(sorter);
  const isReviewing = isSorted(sorter);
  const ranking = sorter.ranked;
  const mismatches = useMemo(
    () => (isReviewing ? findMismatches(ranking, ratings) : []),
    [isReviewing, ranking, ratings],
  );
  const missingMismatchNotes = mismatches.filter(
    m => (mismatchNotes[pairKey(m)] ?? '').trim().length < MIN_REASON_LENGTH,
  );
  const compareError =
    choice === null
      ? 'Choose the better response.'
      : note.trim().length < MIN_REASON_LENGTH
        ? 'Say briefly why it is better.'
        : null;

  /** What the teacher said when they compared these two directly, if they did. */
  const directNote = (a: string, b: string) =>
    history.find(
      h => (h.pair[0] === a && h.pair[1] === b) || (h.pair[0] === b && h.pair[1] === a),
    );

  // ── Navigation ─────────────────────────────────────────────────────────────

  const goToRanking = () => {
    setViewingId(null);
    setStep(1);
  };

  const submitComparison = () => {
    setTriedCompare(true);
    if (compareError || !pair || choice === null) return;
    setHistory(prev => [...prev, {before: sorter, pair, winner: choice, note}]);
    setSorter(answer(sorter, choice));
    setChoice(null);
    setNote('');
    setTriedCompare(false);
  };

  /** Step back one comparison, restoring what was chosen and written. */
  const undoComparison = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory(prev => prev.slice(0, -1));
    setSorter(last.before);
    setChoice(last.winner);
    setNote(last.note);
    setViewingId(null);
  };

  const goNext = () => {
    if (step === 0) {
      if (!isRated(ratings[current.id])) {
        setAttemptedIds(prev => new Set(prev).add(current.id));
        return;
      }
      if (isEditingFromReview) {
        setIsEditingFromReview(false);
        return goToRanking();
      }
      if (isLastResponse) return goToRanking();
      return setRespIndex(i => i + 1);
    }
    if (!isReviewing) return submitComparison();
    setTriedSubmit(true);
    if (missingMismatchNotes.length === 0) setIsSubmitted(true);
  };

  const goBack = () => {
    if (step === 0) return setRespIndex(i => Math.max(0, i - 1));
    if (history.length > 0) return undoComparison();
    setRespIndex(responses.length - 1);
    setStep(0);
  };

  const goTo = (index: number) => {
    if (index === 0) {
      setIsEditingFromReview(false);
      return setStep(0);
    }
    const firstUnrated = responses.findIndex(r => !isRated(ratings[r.id]));
    if (firstUnrated !== -1) {
      setRespIndex(firstUnrated);
      setAttemptedIds(prev => new Set(prev).add(responses[firstUnrated].id));
      return setStep(0);
    }
    goToRanking();
  };

  const editRating = (id: string) => {
    setRespIndex(responses.findIndex(r => r.id === id));
    setIsEditingFromReview(true);
    setStep(0);
  };

  const restart = () => {
    const shuffled = shuffleForTeacher(RESPONSES);
    setResponses(shuffled);
    setStep(0);
    setIsSubmitted(false);
    setRespIndex(0);
    setRatings(freshRatings());
    setAttemptedIds(new Set());
    setIsEditingFromReview(false);
    setSorter(startSorter(shuffled.map(r => r.id)));
    setHistory([]);
    setChoice(null);
    setNote('');
    setTriedCompare(false);
    setMismatchNotes({});
    setTriedSubmit(false);
    setViewingId(null);
  };

  // ── Pieces ─────────────────────────────────────────────────────────────────

  const RatingTokens = ({id}: {id: string}) => {
    const r = ratings[id];
    return (
      <HStack gap={1} wrap="wrap">
        <Token
          size="sm"
          color={r.isCorrect ? 'green' : 'red'}
          label={r.isCorrect ? 'Correct' : 'Incorrect'}
        />
        <Token size="sm" label={`Reasoning ${r.reasoning}`} />
        <Token size="sm" label={`Clarity ${r.clarity}`} />
      </HStack>
    );
  };

  /** Why the ratings prefer `better` over `worse`, in a teacher's words. */
  const ratingGap = (better: string, worse: string) => {
    const b = ratings[better];
    const w = ratings[worse];
    if (b.isCorrect !== w.isCorrect) {
      return `you marked ${labelOf(better)} correct and ${labelOf(worse)} incorrect`;
    }
    return `you rated ${labelOf(better)} higher (reasoning ${b.reasoning} vs ${w.reasoning}, clarity ${b.clarity} vs ${w.clarity})`;
  };

  // ── Stage 1: rate ──────────────────────────────────────────────────────────

  const rateStep = (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={2}>Task</Heading>
        <Card variant="blue" padding={4}>
          <TaskPrompt />
        </Card>
      </VStack>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <StackItem size="fill">
            <Heading level={2}>{current.label}</Heading>
          </StackItem>
          <Text color="secondary" hasTabularNumbers>
            {respIndex + 1} of {responses.length}
          </Text>
        </HStack>
        <ResponseView key={current.id} response={current} />
      </VStack>
    </VStack>
  );

  const ratePanel = (
    <LayoutPanel width={400} hasDivider padding={5} label="Rating">
      <RatingPanel
        key={current.id}
        rating={ratings[current.id]}
        onChange={r => setRatings(prev => ({...prev, [current.id]: r}))}
        showErrors={attemptedIds.has(current.id)}
      />
    </LayoutPanel>
  );

  // ── Stage 2a: compare ──────────────────────────────────────────────────────

  const upTo = maxComparisons(responses.length);

  const compareStep = pair && (
    <VStack gap={5}>
      <VStack gap={1}>
        <HStack gap={3} vAlign="center">
          <StackItem size="fill">
            <Heading level={2}>Which response is better?</Heading>
          </StackItem>
          <Text color="secondary" hasTabularNumbers>
            Comparison {history.length + 1} of up to {upTo}
          </Text>
        </HStack>
        <Text type="supporting" color="secondary">
          Read both and pick the better one overall. Your scores are hidden for
          now, so you can judge each pair on its own. We only ask about pairs
          your earlier picks don't already settle.
        </Text>
      </VStack>
      <Collapsible
        defaultIsOpen={false}
        trigger={<Text weight="medium">Task: solve {TASK.prompt.equation}</Text>}>
        <TaskPrompt />
      </Collapsible>
      <Grid columns={2} gap={5}>
        {[...pair]
          .sort((a, b) => labelOf(a).localeCompare(labelOf(b)))
          .map(id => (
            <VStack key={id} gap={4}>
              <Heading level={2}>{labelOf(id)}</Heading>
              <ResponseView response={responseOf(id)} />
            </VStack>
          ))}
      </Grid>
    </VStack>
  );

  const comparePanel = pair && (() => {
    const [a, b] = [...pair].sort((x, y) => labelOf(x).localeCompare(labelOf(y)));
    const loser = choice === a ? b : a;
    return (
      <LayoutPanel width={400} hasDivider padding={5} label="Comparison">
        <FormLayout defaultOptionality="required">
          <Field
            label="Which is better?"
            inputID="compare-choice"
            isGroupLabel
            status={
              triedCompare && choice === null
                ? {type: 'error', message: 'Choose the better response.'}
                : undefined
            }>
            <SegmentedControl
              label="Which is better?"
              layout="fill"
              value={choice ?? ''}
              onChange={setChoice}>
              <SegmentedControlItem value={a} label={labelOf(a)} />
              <SegmentedControlItem value={b} label={labelOf(b)} />
            </SegmentedControl>
          </Field>
          {choice !== null && (
            <TextArea
              label={`Why is ${labelOf(choice)} better than ${labelOf(loser)}?`}
              description="A sentence or two. This is what makes your ranking useful for training."
              rows={4}
              value={note}
              onChange={setNote}
              status={
                triedCompare && note.trim().length < MIN_REASON_LENGTH
                  ? {type: 'error', message: 'Write at least a short sentence.'}
                  : undefined
              }
            />
          )}
        </FormLayout>
      </LayoutPanel>
    );
  })();

  // ── Stage 2b: review against ratings ───────────────────────────────────────

  const reviewStep = (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>Your ranking</Heading>
        <Text type="supporting" color="secondary">
          This is the order your comparisons produced, now shown with your
          ratings. Click a response to read it again.
        </Text>
      </VStack>

      <List hasDividers>
        {ranking.map((id, i) => {
          const wins = history.filter(h => h.winner === id);
          return (
            <ListItem
              key={id}
              align="start"
              isSelected={viewingId === id}
              onClick={() => setViewingId(id)}
              startContent={
                <Text type="large" weight="semibold" color="secondary" hasTabularNumbers>
                  {`#${i + 1}`}
                </Text>
              }
              label={<Text weight="semibold">{labelOf(id)}</Text>}
              description={
                <VStack gap={2}>
                  <RatingTokens id={id} />
                  {wins.map(h => {
                    const other = h.pair[0] === id ? h.pair[1] : h.pair[0];
                    return (
                      <Text key={other} type="supporting" color="secondary">
                        {`Preferred over ${labelOf(other)}: “${h.note.trim()}”`}
                      </Text>
                    );
                  })}
                </VStack>
              }
              endContent={
                <Button
                  label="Edit rating"
                  variant="ghost"
                  icon={<Icon icon={Pencil} size="sm" />}
                  onClick={() => editRating(id)}
                />
              }
            />
          );
        })}
      </List>

      {mismatches.length === 0 ? (
        <Banner
          status="success"
          icon={<Icon icon={Check} size="md" />}
          title="Your ranking matches your ratings"
          description="Nothing more to add. Submit when you're ready."
          collapsible={false}
        />
      ) : (
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2}>
              {`Your ranking and ratings disagree on ${mismatches.length} ${
                mismatches.length === 1 ? 'pair' : 'pairs'
              }`}
            </Heading>
            <Text type="supporting" color="secondary">
              That's not a mistake. These notes are the most valuable ones,
              because they show what the scores miss. Keep your ranking, or
              edit a rating if it no longer fits.
            </Text>
          </VStack>
          {mismatches.map(m => {
            const key = pairKey(m);
            const value = mismatchNotes[key] ?? '';
            const direct = directNote(m.above, m.below);
            return (
              <Card key={key} variant="muted" padding={4}>
                <VStack gap={3}>
                  <Text weight="medium">
                    {`You ranked ${labelOf(m.above)} above ${labelOf(m.below)}, but ${ratingGap(m.below, m.above)}.`}
                  </Text>
                  {direct && (
                    <Text type="supporting" color="secondary">
                      {`When you compared them you said: “${direct.note.trim()}”`}
                    </Text>
                  )}
                  <TextArea
                    label={`What makes ${labelOf(m.above)} better despite your ratings?`}
                    rows={2}
                    value={value}
                    onChange={v => setMismatchNotes(prev => ({...prev, [key]: v}))}
                    status={
                      triedSubmit && value.trim().length < MIN_REASON_LENGTH
                        ? {type: 'error', message: 'Write at least a short sentence.'}
                        : undefined
                    }
                  />
                </VStack>
              </Card>
            );
          })}
        </VStack>
      )}
    </VStack>
  );

  const viewing = viewingId ? responseOf(viewingId) : undefined;
  const viewPanel = viewing && (
    <LayoutPanel width={560} hasDivider padding={5} label={viewing.label}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <Heading level={2}>{viewing.label}</Heading>
          </StackItem>
          <Button
            label="Close"
            variant="ghost"
            isIconOnly
            icon={<Icon icon={X} size="md" />}
            onClick={() => setViewingId(null)}
          />
        </HStack>
        <RatingTokens id={viewing.id} />
        <ResponseView key={viewing.id} response={viewing} />
      </VStack>
    </LayoutPanel>
  );

  const doneState = (
    <EmptyState
      icon={<Icon icon={PartyPopper} size="lg" />}
      title="Ranking submitted"
      description={`Final order: ${ranking.map(labelOf).join(' > ')}. Thank you. Your ratings, comparisons and notes are saved with this task.`}
      actions={
        <HStack gap={2}>
          <Button label="Start over (demo)" variant="secondary" onClick={restart} />
          <Button
            label="Next task"
            variant="primary"
            onClick={() =>
              showToast({body: 'Demo: the next task would open here', uniqueID: 'next'})
            }
          />
        </HStack>
      }
    />
  );

  // ── Frame ──────────────────────────────────────────────────────────────────

  const willFinish = choice !== null && isSorted(answer(sorter, choice));

  const footerMessage =
    step === 0
      ? attemptedIds.has(current.id) && !isRated(ratings[current.id])
        ? `Rate ${current.label} before moving on.`
        : null
      : !isReviewing
        ? triedCompare
          ? compareError
          : null
        : triedSubmit && missingMismatchNotes.length > 0
          ? 'Add a note for each flagged pair.'
          : null;

  const nextLabel =
    step === 0
      ? isEditingFromReview
        ? 'Back to ranking'
        : isLastResponse
          ? 'Continue to ranking'
          : 'Next response'
      : !isReviewing
        ? willFinish
          ? 'See ranking'
          : 'Next comparison'
        : 'Submit ranking';

  const backLabel =
    step === 0
      ? 'Previous response'
      : history.length === 0
        ? 'Back to rating'
        : !isReviewing
          ? 'Previous comparison'
          : 'Back to comparisons';

  const stepHasError = (i: number) =>
    i === 0
      ? responses.some(r => attemptedIds.has(r.id) && !isRated(ratings[r.id]))
      : (!isReviewing && triedCompare && compareError !== null) ||
        (isReviewing && triedSubmit && missingMismatchNotes.length > 0);

  const content = isSubmitted
    ? doneState
    : step === 0
      ? rateStep
      : isReviewing
        ? reviewStep
        : compareStep;

  const endPanel = isSubmitted
    ? undefined
    : step === 0
      ? ratePanel
      : isReviewing
        ? viewPanel || undefined
        : comparePanel || undefined;

  return (
    <AppShell mobileNav={false} variant="surface">
      <Layout
        height="fill"
        // Two responses side by side need the extra room; every other view
        // keeps the v2 width.
        contentWidth={isSubmitted ? 720 : step === 1 && !isReviewing ? 1440 : 1280}
        padding={5}
        defaultHasDividers
        header={
          <LayoutHeader hasDivider={false}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Text type="supporting" color="secondary">
                  {TASK.breadcrumb.join(' / ')}
                </Text>
                <Heading level={1}>{TASK.title}</Heading>
              </VStack>
              <Stepper
                activeStep={isSubmitted ? STEPS.length : step}
                orientation="horizontal"
                onStepClick={isSubmitted ? undefined : goTo}
                label="Annotation progress"
                density="balanced"
                indicatorPosition="on-track">
                {STEPS.map((s, i) => (
                  <Step
                    key={s.label}
                    step={i}
                    label={s.label}
                    status={stepHasError(i) ? 'error' : undefined}
                  />
                ))}
              </Stepper>
            </VStack>
          </LayoutHeader>
        }
        content={<LayoutContent role="main">{content}</LayoutContent>}
        end={endPanel}
        footer={
          isSubmitted ? undefined : (
            <LayoutFooter>
              <HStack wrap="wrap" gap={3} vAlign="center">
                <StackItem size="fill" style={footerZone}>
                  <HStack gap={3} vAlign="center" wrap="wrap">
                    <Button
                      label="Save & exit"
                      variant="ghost"
                      onClick={() =>
                        showToast({
                          body: 'Demo: your progress would be saved here',
                          uniqueID: 'save-exit',
                        })
                      }
                    />
                    {footerMessage && (
                      <Text type="supporting" color="secondary">
                        {footerMessage}
                      </Text>
                    )}
                  </HStack>
                </StackItem>
                <Text type="supporting" color="secondary">
                  Step {step + 1} of {STEPS.length}
                </Text>
                <StackItem size="fill" style={footerActionsZone}>
                  <HStack wrap="wrap" gap={3} hAlign="end">
                    <Button
                      label={backLabel}
                      variant="secondary"
                      isDisabled={step === 0 && respIndex === 0}
                      onClick={goBack}
                    />
                    <Button label={nextLabel} variant="primary" onClick={goNext} />
                  </HStack>
                </StackItem>
              </HStack>
            </LayoutFooter>
          )
        }
      />
    </AppShell>
  );
}
