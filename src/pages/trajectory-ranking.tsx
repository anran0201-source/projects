/**
 * Trajectory ranking — the annotator flow, end to end (v2).
 *
 *   1. Rate responses    the task sits above one response at a time
 *                        ("Response A · 1 of 3"); rate it before moving on:
 *                        correct? reasoning 1–5, clarity 1–5, optional notes
 *   2. Rank & explain    a suggested order built from the ratings (correct
 *                        first, then reasoning + clarity) with a "why" box on
 *                        every row; clicking a row shows that response in the
 *                        side panel. Ties must be settled before submitting.
 *
 * Built on the Astryx form-wizard template: horizontal Stepper pinned in the
 * header, Back / Next pinned in the footer, validation on leave.
 */

import {useMemo, useState, type CSSProperties} from 'react';
import {ChevronLeft, ChevronRight, PartyPopper, X} from 'lucide-react';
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
  groupKey,
  isRated,
  moveItem,
  ratingsSignature,
  suggestOrder,
  tieGroups,
  total,
  type Rating,
} from './ranking/logic';
import {RatingPanel} from './ranking/RatingPanel';
import {ResponseView, TaskPrompt} from './ranking/ResponseView';

const STEPS = [{label: 'Rate responses'}, {label: 'Rank & explain'}];

const footerZone: CSSProperties = {flexBasis: 0};
const footerActionsZone: CSSProperties = {flexBasis: 0, minWidth: 'fit-content'};

const labelOf = (id: string) => RESPONSES.find(r => r.id === id)?.label ?? id;

export default function TrajectoryRankingPage() {
  const showToast = useToast();

  const [step, setStep] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Step 1 — ratings, one response at a time
  const [respIndex, setRespIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, Rating>>(() =>
    Object.fromEntries(RESPONSES.map(r => [r.id, EMPTY_RATING])),
  );
  // Responses the teacher tried to leave unrated: only these show errors.
  const [attemptedIds, setAttemptedIds] = useState<ReadonlySet<string>>(new Set());

  // Step 2 — ranking and reasons
  const [suggestion, setSuggestion] = useState<string[]>([]);
  const [suggestedFor, setSuggestedFor] = useState('');
  const [order, setOrder] = useState<string[]>([]);
  const [resolvedTies, setResolvedTies] = useState<ReadonlySet<string>>(new Set());
  // Responses the teacher picked up and moved (others only shift around them).
  const [movedIds, setMovedIds] = useState<ReadonlySet<string>>(new Set());
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);

  // ── Derived ────────────────────────────────────────────────────────────────

  const current = RESPONSES[respIndex];
  const isLastResponse = respIndex === RESPONSES.length - 1;

  const ties = useMemo(
    () => (suggestion.length ? tieGroups(suggestion, ratings) : []),
    [suggestion, ratings],
  );
  const openTies = ties.filter(g => !resolvedTies.has(groupKey(g)));
  const inOpenTie = (id: string) => openTies.some(g => g.includes(id));
  const tieOf = (id: string) => ties.find(g => g.includes(id));
  const missingReasons = order.filter(
    id => (reasons[id] ?? '').trim().length < MIN_REASON_LENGTH,
  );

  const reorderable = useMemo(
    () =>
      createReorderable({
        onReorder: ({key, to}) => {
          const id = String(key);
          setOrder(prev => moveItem(prev, id, to));
          setMovedIds(prev => new Set(prev).add(id));
          // Moving a tied response is a decision about that tie.
          const group = ties.find(g => g.includes(id));
          if (group) {
            setResolvedTies(prev => new Set(prev).add(groupKey(group)));
          }
        },
      }),
    [ties],
  );

  // ── Navigation ─────────────────────────────────────────────────────────────

  /** Build (or rebuild, if ratings changed) the suggested order. */
  const enterRanking = () => {
    const sig = ratingsSignature(ratings);
    if (sig !== suggestedFor) {
      const next = suggestOrder(RESPONSES, ratings);
      if (suggestedFor) {
        showToast({
          body: 'Your ratings changed, so the suggested order was updated.',
          uniqueID: 'order-updated',
        });
      }
      setSuggestion(next);
      setOrder(next);
      setResolvedTies(new Set());
      setMovedIds(new Set());
      setSuggestedFor(sig);
      setSelectedId(next[0]);
    }
    // Seed each reason with the teacher's notes from rating, once.
    setReasons(prev => {
      const next = {...prev};
      for (const r of RESPONSES) {
        if (next[r.id] === undefined) next[r.id] = ratings[r.id].notes;
      }
      return next;
    });
    setStep(1);
  };

  const goNext = () => {
    if (step === 0) {
      if (!isRated(ratings[current.id])) {
        setAttemptedIds(prev => new Set(prev).add(current.id));
        return;
      }
      if (isLastResponse) return enterRanking();
      return setRespIndex(i => i + 1);
    }
    setTriedSubmit(true);
    if (openTies.length === 0 && missingReasons.length === 0) setIsSubmitted(true);
  };

  const goBack = () => {
    if (step === 1) {
      setStep(0);
      setRespIndex(RESPONSES.length - 1);
      return;
    }
    setRespIndex(i => Math.max(0, i - 1));
  };

  const goTo = (index: number) => {
    if (index === 0) return setStep(0);
    // Forward through the stepper only once every response is rated.
    const firstUnrated = RESPONSES.findIndex(r => !isRated(ratings[r.id]));
    if (firstUnrated !== -1) {
      setStep(0);
      setRespIndex(firstUnrated);
      setAttemptedIds(prev => new Set(prev).add(RESPONSES[firstUnrated].id));
      return;
    }
    enterRanking();
  };

  const restart = () => {
    setStep(0);
    setIsSubmitted(false);
    setRespIndex(0);
    setRatings(Object.fromEntries(RESPONSES.map(r => [r.id, EMPTY_RATING])));
    setAttemptedIds(new Set());
    setSuggestion([]);
    setSuggestedFor('');
    setOrder([]);
    setResolvedTies(new Set());
    setMovedIds(new Set());
    setReasons({});
    setSelectedId(null);
    setTriedSubmit(false);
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
        <Token size="sm" color="gray" label={`Score ${total(r)} / 10`} />
      </HStack>
    );
  };

  /** How a moved response's place differs from the suggestion. */
  const placeNote = (id: string) => {
    const now = order.indexOf(id);
    const was = suggestion.indexOf(id);
    if (!movedIds.has(id) || now === was) return null;
    return {direction: now < was ? 'up' : 'down', from: was + 1};
  };

  const incorrectAboveCorrect = (id: string) => {
    const i = order.indexOf(id);
    return (
      !ratings[id].isCorrect && order.slice(i + 1).some(o => ratings[o].isCorrect)
    );
  };

  const reasonPrompt = (id: string) => {
    const moved = placeNote(id);
    if (moved) {
      return `You moved this ${moved.direction} from #${moved.from}. What did your ratings not capture?`;
    }
    const tie = tieOf(id);
    if (tie) {
      const others = tie.filter(t => t !== id).map(labelOf).join(' and ');
      return `It tied with ${others} on your ratings. What decided its place?`;
    }
    return order.indexOf(id) === 0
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
          <HStack gap={1} vAlign="center">
            <Button
              label="Previous response"
              variant="ghost"
              isIconOnly
              icon={<Icon icon={ChevronLeft} size="md" />}
              isDisabled={respIndex === 0}
              onClick={goBack}
            />
            <Text color="secondary" hasTabularNumbers>
              {respIndex + 1} of {RESPONSES.length}
            </Text>
            <Button
              label="Next response"
              variant="ghost"
              isIconOnly
              icon={<Icon icon={ChevronRight} size="md" />}
              isDisabled={isLastResponse}
              onClick={goNext}
            />
          </HStack>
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

  // ── Step 2: rank & explain ─────────────────────────────────────────────────

  const rankStep = (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={2}>Rank and explain</Heading>
        <Text type="supporting" color="secondary">
          We've put the responses in a suggested order from your ratings:
          correct answers first, then by reasoning + clarity. Drag the handles
          to change it, and say why each one sits where it does. Click a row to
          read that response.
        </Text>
      </VStack>

      {openTies.map(group => (
        <Banner
          key={groupKey(group)}
          status={triedSubmit ? 'error' : 'warning'}
          title={`Your ratings tie ${group.map(labelOf).join(' and ')}`}
          description="Which is better? Drag to reorder them, or keep the order shown."
          collapsible={false}
          endContent={
            <Button
              label="Keep this order"
              variant="secondary"
              onClick={() =>
                setResolvedTies(prev => new Set(prev).add(groupKey(group)))
              }
            />
          }
        />
      ))}

      <List hasDividers reorderable={reorderable}>
        {order.map((id, i) => {
          const moved = placeNote(id);
          const reason = reasons[id] ?? '';
          return (
            <ListItem
              key={id}
              itemKey={id}
              align="start"
              isSelected={selectedId === id}
              onClick={() => setSelectedId(id)}
              startContent={
                <Text type="large" weight="semibold" color="secondary" hasTabularNumbers>
                  {`#${i + 1}`}
                </Text>
              }
              label={<Text weight="semibold">{labelOf(id)}</Text>}
              description={
                <VStack gap={3}>
                  <VStack gap={1}>
                    <RatingTokens id={id} />
                    {(inOpenTie(id) || moved || incorrectAboveCorrect(id)) && (
                      <HStack gap={1} wrap="wrap">
                        {inOpenTie(id) && (
                          <Token size="sm" color="yellow" label="Tie: your call" />
                        )}
                        {moved && (
                          <Token
                            size="sm"
                            color="blue"
                            label={`Moved ${moved.direction} from #${moved.from}`}
                          />
                        )}
                        {incorrectAboveCorrect(id) && (
                          <Token
                            size="sm"
                            color="orange"
                            label="Incorrect answer ranked above a correct one"
                          />
                        )}
                      </HStack>
                    )}
                  </VStack>
                  <TextArea
                    label={`Why is it ranked #${i + 1}?`}
                    description={reasonPrompt(id)}
                    rows={2}
                    value={reason}
                    onFocus={() => setSelectedId(id)}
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

  const viewing = RESPONSES.find(r => r.id === selectedId);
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
            onClick={() => setSelectedId(null)}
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
      description={`Final order: ${order.map(labelOf).join(' > ')}. Thank you. Your ratings and explanations are saved with this task.`}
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
      : triedSubmit && openTies.length > 0
        ? 'Decide the order of tied responses first.'
        : triedSubmit && missingReasons.length > 0
          ? `Explain the rank of ${missingReasons.map(labelOf).join(', ')}.`
          : null;

  const nextLabel =
    step === 1 ? 'Submit ranking' : isLastResponse ? 'Continue to ranking' : 'Next response';

  const stepHasError = (i: number) =>
    i === 0
      ? RESPONSES.some(r => attemptedIds.has(r.id) && !isRated(ratings[r.id]))
      : triedSubmit && (openTies.length > 0 || missingReasons.length > 0);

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
              <HStack wrap="wrap" gap={3} vAlign="center">
                <StackItem size="fill">
                  <VStack gap={1}>
                    <Text type="supporting" color="secondary">
                      {TASK.breadcrumb.join(' / ')}
                    </Text>
                    <Heading level={1}>{TASK.title}</Heading>
                  </VStack>
                </StackItem>
                {!isSubmitted && (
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
                )}
              </HStack>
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
            {isSubmitted ? doneState : step === 0 ? rateStep : rankStep}
          </LayoutContent>
        }
        end={isSubmitted ? undefined : step === 0 ? ratePanel : viewPanel || undefined}
        footer={
          isSubmitted ? undefined : (
            <LayoutFooter>
              <HStack wrap="wrap" gap={3} vAlign="center">
                <StackItem size="fill" style={footerZone}>
                  {footerMessage && (
                    <Text type="supporting" color="secondary">
                      {footerMessage}
                    </Text>
                  )}
                </StackItem>
                <Text type="supporting" color="secondary">
                  Step {step + 1} of {STEPS.length}
                </Text>
                <StackItem size="fill" style={footerActionsZone}>
                  <HStack wrap="wrap" gap={3} hAlign="end">
                    <Button
                      label={step === 0 ? 'Previous response' : 'Back to rating'}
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
