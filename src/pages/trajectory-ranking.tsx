/**
 * Trajectory ranking — the annotator flow, end to end (v3: blind ranking).
 *
 *   1. Rate responses      the task sits above one response at a time; rate
 *                          it before moving on: correct? reasoning 1–5,
 *                          clarity 1–5, optional notes
 *   2. Rank (blind)        scores hidden. "Which is best?", then "Which is
 *                          best of the rest?" — every place is an active
 *                          choice, so there is no default order to anchor on
 *   3. Review & explain    the ratings are revealed beside the ranking; pairs
 *                          ranked against the teacher's own ratings are
 *                          flagged as worth explaining, not as errors
 *
 * Responses are shuffled per teacher (and lettered in the order shown), and
 * model names are never shown. Built on the Astryx form-wizard template.
 */

import {useMemo, useState, type CSSProperties} from 'react';
import {Check, PartyPopper, Pencil, X} from 'lucide-react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Icon} from '@astryxdesign/core/Icon';
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Stack';
import {Step, Stepper} from '@astryxdesign/core/Stepper';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Token} from '@astryxdesign/core/Token';
import {useToast} from '@astryxdesign/core/Toast';
import {createReorderable} from '@astryxdesign/core';
import {RESPONSES, TASK} from './ranking/data';
import {
  EMPTY_RATING,
  MIN_REASON_LENGTH,
  findMismatches,
  isRated,
  moveItem,
  shuffleForTeacher,
  type Rating,
} from './ranking/logic';
import {RatingPanel} from './ranking/RatingPanel';
import {ResponseView, TaskPrompt} from './ranking/ResponseView';

const STEPS = [
  {label: 'Rate responses'},
  {label: 'Rank'},
  {label: 'Review & explain'},
];

const footerZone: CSSProperties = {flexBasis: 0};
const footerActionsZone: CSSProperties = {flexBasis: 0, minWidth: 'fit-content'};

const freshRatings = () =>
  Object.fromEntries(RESPONSES.map(r => [r.id, EMPTY_RATING]));

/** First line of a response's answer: enough to recognise it, no scores. */
const preview = (text: string) => text.split('\n').find(l => l.trim()) ?? '';

export default function TrajectoryRankingPage() {
  const showToast = useToast();

  // Shuffled once per teacher (here: per page load / restart).
  const [responses, setResponses] = useState(() => shuffleForTeacher(RESPONSES));
  const labelOf = (id: string) => responses.find(r => r.id === id)?.label ?? id;

  const [step, setStep] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Step 1 — ratings, one response at a time
  const [respIndex, setRespIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, Rating>>(freshRatings);
  const [attemptedIds, setAttemptedIds] = useState<ReadonlySet<string>>(new Set());
  // Set when "Edit rating" was used from the review step, to return there.
  const [isEditingFromReview, setIsEditingFromReview] = useState(false);

  // Step 2 — blind ranking: picked responses, best first
  const [ranked, setRanked] = useState<string[]>([]);
  const [triedDoneRanking, setTriedDoneRanking] = useState(false);

  // Step 3 — review & explain
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [triedSubmit, setTriedSubmit] = useState(false);
  // Not shown: whether the order changed after scores were revealed. Worth
  // logging, as a measure of how much the scores pull on the ranking.
  const [, setReorderedAfterReveal] = useState(false);

  const [viewingId, setViewingId] = useState<string | null>(null);

  // ── Derived ────────────────────────────────────────────────────────────────

  const current = responses[respIndex];
  const isLastResponse = respIndex === responses.length - 1;
  const pool = responses.filter(r => !ranked.includes(r.id));
  const mismatches = useMemo(
    () => findMismatches(ranked, ratings),
    [ranked, ratings],
  );
  const missingReasons = ranked.filter(
    id => (reasons[id] ?? '').trim().length < MIN_REASON_LENGTH,
  );

  const rankReorderable = useMemo(
    () =>
      createReorderable({
        onReorder: ({key, to}) => setRanked(prev => moveItem(prev, String(key), to)),
      }),
    [],
  );
  const reviewReorderable = useMemo(
    () =>
      createReorderable({
        onReorder: ({key, to}) => {
          setRanked(prev => moveItem(prev, String(key), to));
          setReorderedAfterReveal(true);
        },
      }),
    [],
  );

  // ── Navigation ─────────────────────────────────────────────────────────────

  const goToStep = (index: number) => {
    setViewingId(null);
    if (index === 2) {
      // Seed each reason with the teacher's notes from rating, once.
      setReasons(prev => {
        const next = {...prev};
        for (const r of responses) {
          if (next[r.id] === undefined) next[r.id] = ratings[r.id].notes;
        }
        return next;
      });
    }
    setStep(index);
  };

  const pick = (id: string) => {
    const next = [...ranked, id];
    // With one response left, its place is decided: fill it in.
    const rest = responses.filter(r => !next.includes(r.id));
    setRanked(rest.length === 1 ? [...next, rest[0].id] : next);
  };

  const goNext = () => {
    if (step === 0) {
      if (!isRated(ratings[current.id])) {
        setAttemptedIds(prev => new Set(prev).add(current.id));
        return;
      }
      if (isEditingFromReview) {
        setIsEditingFromReview(false);
        return goToStep(2);
      }
      if (isLastResponse) return goToStep(1);
      return setRespIndex(i => i + 1);
    }
    if (step === 1) {
      setTriedDoneRanking(true);
      if (pool.length === 0) goToStep(2);
      return;
    }
    setTriedSubmit(true);
    if (missingReasons.length === 0) setIsSubmitted(true);
  };

  const goBack = () => {
    if (step === 0) return setRespIndex(i => Math.max(0, i - 1));
    if (step === 1) {
      setRespIndex(responses.length - 1);
      return goToStep(0);
    }
    goToStep(1);
  };

  const goTo = (index: number) => {
    if (index <= step) {
      setIsEditingFromReview(false);
      return goToStep(index);
    }
    const firstUnrated = responses.findIndex(r => !isRated(ratings[r.id]));
    if (firstUnrated !== -1) {
      setRespIndex(firstUnrated);
      setAttemptedIds(prev => new Set(prev).add(responses[firstUnrated].id));
      return goToStep(0);
    }
    if (index === 2 && pool.length > 0) {
      setTriedDoneRanking(true);
      return goToStep(1);
    }
    goToStep(index);
  };

  const editRating = (id: string) => {
    setRespIndex(responses.findIndex(r => r.id === id));
    setIsEditingFromReview(true);
    goToStep(0);
  };

  const restart = () => {
    setResponses(shuffleForTeacher(RESPONSES));
    setStep(0);
    setIsSubmitted(false);
    setRespIndex(0);
    setRatings(freshRatings());
    setAttemptedIds(new Set());
    setIsEditingFromReview(false);
    setRanked([]);
    setTriedDoneRanking(false);
    setReasons({});
    setTriedSubmit(false);
    setReorderedAfterReveal(false);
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
    return `you rated ${labelOf(better)} higher (${b.reasoning} + ${b.clarity} vs ${w.reasoning} + ${w.clarity})`;
  };

  const reasonPrompt = (id: string) => {
    const above = mismatches.filter(m => m.above === id).map(m => m.below);
    const below = mismatches.filter(m => m.below === id).map(m => m.above);
    if (above.length) {
      return `What made it better than ${above.map(labelOf).join(' and ')}, despite your ratings?`;
    }
    if (below.length) {
      return `What held it back behind ${below.map(labelOf).join(' and ')}, despite your ratings?`;
    }
    return ranked.indexOf(id) === 0
      ? 'What makes it the best of the set?'
      : 'What puts it here relative to the ones above and below?';
  };

  // ── Step 1: rate ───────────────────────────────────────────────────────────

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

  // ── Step 2: rank, blind ────────────────────────────────────────────────────

  const nextPlace = ranked.length + 1;

  const rankStep = (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>Rank the responses</Heading>
        <Text type="supporting" color="secondary">
          Pick the best response first, then the best of the rest. Your scores
          are hidden for now, so you can judge each response as a whole. Click
          a response to read it again.
        </Text>
      </VStack>

      <VStack gap={2}>
        <Heading level={3}>Your ranking</Heading>
        {ranked.length > 0 && (
          <List hasDividers reorderable={rankReorderable}>
            {ranked.map((id, i) => (
              <ListItem
                key={id}
                itemKey={id}
                isSelected={viewingId === id}
                onClick={() => setViewingId(id)}
                startContent={
                  <Text type="large" weight="semibold" hasTabularNumbers>
                    {`#${i + 1}`}
                  </Text>
                }
                label={<Text weight="semibold">{labelOf(id)}</Text>}
                description={
                  ratings[id].notes
                    ? `Your note: ${ratings[id].notes}`
                    : preview(responses.find(r => r.id === id)!.finalAnswer)
                }
                endContent={
                  <Button
                    label={`Unrank ${labelOf(id)}`}
                    variant="ghost"
                    isIconOnly
                    icon={<Icon icon={X} size="sm" />}
                    onClick={() => setRanked(prev => prev.filter(r => r !== id))}
                  />
                }
              />
            ))}
          </List>
        )}
        {pool.length > 0 && (
          <List hasDividers>
            {pool.map((_, i) => (
              <ListItem
                key={`slot-${i}`}
                startContent={
                  <Text type="large" weight="semibold" color="disabled" hasTabularNumbers>
                    {`#${nextPlace + i}`}
                  </Text>
                }
                label={<Text color="disabled">Not placed yet</Text>}
              />
            ))}
          </List>
        )}
      </VStack>

      {pool.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>
            {ranked.length === 0 ? 'Which response is best?' : 'Which is best of the rest?'}
          </Heading>
          {triedDoneRanking && (
            <Banner
              status="error"
              title="Place every response before moving on."
              collapsible={false}
            />
          )}
          <List hasDividers>
            {pool.map(r => (
              <ListItem
                key={r.id}
                isSelected={viewingId === r.id}
                onClick={() => setViewingId(r.id)}
                label={<Text weight="semibold">{r.label}</Text>}
                description={
                  ratings[r.id].notes
                    ? `Your note: ${ratings[r.id].notes}`
                    : preview(r.finalAnswer)
                }
                endContent={
                  <Button
                    label={`Pick as #${nextPlace}`}
                    variant="secondary"
                    onClick={() => pick(r.id)}
                  />
                }
              />
            ))}
          </List>
        </VStack>
      )}
    </VStack>
  );

  // ── Step 3: review & explain ───────────────────────────────────────────────

  const reviewStep = (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={2}>Review and explain</Heading>
        <Text type="supporting" color="secondary">
          Here is your ranking with your ratings beside it. Where the two
          disagree, that is not a mistake: those notes are the most valuable
          ones, because they show what the scores miss.
        </Text>
      </VStack>

      {mismatches.length > 0 ? (
        <Banner
          status="info"
          title={`Your ranking and your ratings disagree on ${mismatches.length} ${
            mismatches.length === 1 ? 'pair' : 'pairs'
          }`}
          description="Keep your order or change it. Either way, tell us what made the difference."
          collapsible={false}
        />
      ) : (
        <Banner
          status="success"
          title="Your ranking matches your ratings"
          description="Add a short note on what puts each response in its place."
          collapsible={false}
        />
      )}

      <List hasDividers reorderable={reviewReorderable}>
        {ranked.map((id, i) => {
          const reason = reasons[id] ?? '';
          const outranks = mismatches.filter(m => m.above === id);
          const outrankedBy = mismatches.filter(m => m.below === id);
          const agrees = outranks.length === 0 && outrankedBy.length === 0;
          return (
            <ListItem
              key={id}
              itemKey={id}
              align="start"
              isSelected={viewingId === id}
              onClick={() => setViewingId(id)}
              startContent={
                <Text type="large" weight="semibold" color="secondary" hasTabularNumbers>
                  {`#${i + 1}`}
                </Text>
              }
              label={<Text weight="semibold">{labelOf(id)}</Text>}
              endContent={
                <Button
                  label="Edit rating"
                  variant="ghost"
                  icon={<Icon icon={Pencil} size="sm" />}
                  onClick={() => editRating(id)}
                />
              }
              description={
                <VStack gap={3}>
                  <VStack gap={1}>
                    <RatingTokens id={id} />
                    {agrees ? (
                      <HStack gap={1} vAlign="center">
                        <Icon icon={Check} size="sm" />
                        <Text type="supporting" color="secondary">
                          Matches your ratings
                        </Text>
                      </HStack>
                    ) : (
                      <VStack gap={1}>
                        {outranks.map(m => (
                          <Text key={m.below} type="supporting" weight="medium">
                            {`Ranked above ${labelOf(m.below)}, but ${ratingGap(m.below, id)}.`}
                          </Text>
                        ))}
                        {outrankedBy.map(m => (
                          <Text key={m.above} type="supporting" weight="medium">
                            {`Ranked below ${labelOf(m.above)}, but ${ratingGap(id, m.above)}.`}
                          </Text>
                        ))}
                      </VStack>
                    )}
                  </VStack>
                  <TextArea
                    label={`Why is it ranked #${i + 1}?`}
                    description={reasonPrompt(id)}
                    rows={2}
                    value={reason}
                    onChange={v => setReasons(prev => ({...prev, [id]: v}))}
                    status={
                      triedSubmit && reason.trim().length < MIN_REASON_LENGTH
                        ? {type: 'error', message: 'Write at least a short sentence.'}
                        : undefined
                    }
                  />
                </VStack>
              }
            />
          );
        })}
      </List>
    </VStack>
  );

  // ── Side panel: read a response (scores only once revealed) ────────────────

  const viewing = responses.find(r => r.id === viewingId);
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
        {step === 2 ? (
          <RatingTokens id={viewing.id} />
        ) : (
          ratings[viewing.id].notes && (
            <Text type="supporting" color="secondary">
              Your note: {ratings[viewing.id].notes}
            </Text>
          )
        )}
        <ResponseView key={viewing.id} response={viewing} />
      </VStack>
    </LayoutPanel>
  );

  const doneState = (
    <EmptyState
      icon={<Icon icon={PartyPopper} size="lg" />}
      title="Ranking submitted"
      description={`Final order: ${ranked.map(labelOf).join(' > ')}. Thank you. Your ratings and explanations are saved with this task.`}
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

  const footerMessage =
    step === 0
      ? attemptedIds.has(current.id) && !isRated(ratings[current.id])
        ? `Rate ${current.label} before moving on.`
        : null
      : step === 1
        ? triedDoneRanking && pool.length > 0
          ? 'Place every response first.'
          : null
        : triedSubmit && missingReasons.length > 0
          ? `Explain the rank of ${missingReasons.map(labelOf).join(', ')}.`
          : null;

  const nextLabel =
    step === 0
      ? isEditingFromReview
        ? 'Back to review'
        : isLastResponse
          ? 'Continue to ranking'
          : 'Next response'
      : step === 1
        ? 'Done ranking'
        : 'Submit ranking';

  const backLabel =
    step === 0 ? 'Previous response' : step === 1 ? 'Back to rating' : 'Back to ranking';

  const stepHasError = (i: number) =>
    i === 0
      ? responses.some(r => attemptedIds.has(r.id) && !isRated(ratings[r.id]))
      : i === 1
        ? triedDoneRanking && pool.length > 0
        : triedSubmit && missingReasons.length > 0;

  return (
    <AppShell mobileNav={false} variant="surface">
      <Layout
        height="fill"
        contentWidth={isSubmitted ? 720 : 1280}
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
        content={
          <LayoutContent role="main">
            {isSubmitted
              ? doneState
              : [rateStep, rankStep, reviewStep][step]}
          </LayoutContent>
        }
        end={
          isSubmitted ? undefined : step === 0 ? ratePanel : viewPanel || undefined
        }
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
