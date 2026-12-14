/**
 * Trajectory ranking — the annotator flow, end to end.
 *
 *   1. Read the task       what was asked, and what a good answer includes
 *   2. Rate responses      one at a time: correct? reasoning 1–5, clarity 1–5
 *   3. Rank                a suggested order built from the ratings
 *                          (correct first, then reasoning + clarity); ties
 *                          must be settled by the teacher
 *   4. Explain & submit    a "why this rank" note per response
 *
 * Built on the Astryx form-wizard template: horizontal Stepper pinned in the
 * header, Back / Next pinned in the footer, validation on leave.
 */

import {useMemo, useState, type CSSProperties} from 'react';
import {CircleCheck, Eye, Lightbulb, PartyPopper} from 'lucide-react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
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
import {Tab, TabList} from '@astryxdesign/core/TabList';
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

const STEPS = [
  {label: 'Read the task'},
  {label: 'Rate responses'},
  {label: 'Rank'},
  {label: 'Explain & submit'},
];

const footerZone: CSSProperties = {flexBasis: 0};
const footerActionsZone: CSSProperties = {flexBasis: 0, minWidth: 'fit-content'};

const labelOf = (id: string) => RESPONSES.find(r => r.id === id)?.label ?? id;

export default function TrajectoryRankingPage() {
  const showToast = useToast();

  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [attempted, setAttempted] = useState<ReadonlySet<number>>(new Set());
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Step 2 — ratings
  const [activeId, setActiveId] = useState(RESPONSES[0].id);
  const [ratings, setRatings] = useState<Record<string, Rating>>(() =>
    Object.fromEntries(RESPONSES.map(r => [r.id, EMPTY_RATING])),
  );

  // Step 3 — ranking
  const [suggestion, setSuggestion] = useState<string[]>([]);
  const [suggestedFor, setSuggestedFor] = useState('');
  const [order, setOrder] = useState<string[]>([]);
  const [resolvedTies, setResolvedTies] = useState<ReadonlySet<string>>(new Set());
  // Responses the teacher picked up and moved (others only shift around them).
  const [movedIds, setMovedIds] = useState<ReadonlySet<string>>(new Set());

  // Step 4 — reasons
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const [viewingId, setViewingId] = useState<string | null>(null);

  // ── Derived ────────────────────────────────────────────────────────────────

  const unrated = RESPONSES.filter(r => !isRated(ratings[r.id]));
  const ties = useMemo(
    () => (suggestion.length ? tieGroups(suggestion, ratings) : []),
    [suggestion, ratings],
  );
  const openTies = ties.filter(g => !resolvedTies.has(groupKey(g)));
  const inOpenTie = (id: string) => openTies.some(g => g.includes(id));
  const tieOf = (id: string) => ties.find(g => g.includes(id));

  const errorsByStep: string[][] = [
    [],
    unrated.map(r => `${r.label} needs all three ratings.`),
    openTies.map(
      g => `Decide the order of ${g.map(labelOf).join(' and ')}.`,
    ),
    order
      .filter(id => (reasons[id] ?? '').trim().length < MIN_REASON_LENGTH)
      .map(id => id),
  ];
  const hasErrors = (i: number) => errorsByStep[i].length > 0;
  const shownErrors = (i: number) => (attempted.has(i) ? errorsByStep[i] : []);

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
  const ensureSuggestion = () => {
    const sig = ratingsSignature(ratings);
    if (sig === suggestedFor) return;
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
  };

  const enter = (index: number) => {
    if (index >= 2) ensureSuggestion();
    if (index === 3) {
      // Seed each reason with the teacher's notes from rating, once.
      setReasons(prev => {
        const next = {...prev};
        for (const r of RESPONSES) {
          if (next[r.id] === undefined) next[r.id] = ratings[r.id].notes;
        }
        return next;
      });
    }
    setStep(index);
    setMaxReached(m => Math.max(m, index));
  };

  const goNext = () => {
    setAttempted(prev => new Set(prev).add(step));
    if (hasErrors(step)) {
      if (step === 1) setActiveId(unrated[0].id);
      return;
    }
    if (step === STEPS.length - 1) {
      setIsSubmitted(true);
      return;
    }
    enter(step + 1);
  };

  const goTo = (index: number) => {
    if (index <= step) return setStep(index);
    // Forward through the stepper still validates every step in between.
    for (let i = step; i < index; i++) {
      if (hasErrors(i)) {
        setAttempted(prev => new Set(prev).add(i));
        if (i === 1) setActiveId(unrated[0].id);
        return enter(i);
      }
    }
    if (index <= maxReached + 1) enter(index);
  };

  const restart = () => {
    setStep(0);
    setMaxReached(0);
    setAttempted(new Set());
    setIsSubmitted(false);
    setActiveId(RESPONSES[0].id);
    setRatings(Object.fromEntries(RESPONSES.map(r => [r.id, EMPTY_RATING])));
    setSuggestion([]);
    setSuggestedFor('');
    setOrder([]);
    setResolvedTies(new Set());
    setMovedIds(new Set());
    setReasons({});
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

  /** How this response's place differs from the suggestion, if at all. */
  const placeNote = (id: string) => {
    const now = order.indexOf(id);
    const was = suggestion.indexOf(id);
    if (!movedIds.has(id) || now === was) return null;
    return {direction: now < was ? 'up' : 'down', from: was + 1, to: now + 1};
  };

  const incorrectAboveCorrect = (id: string) => {
    const i = order.indexOf(id);
    return (
      !ratings[id].isCorrect && order.slice(i + 1).some(o => ratings[o].isCorrect)
    );
  };

  const reasonPrompt = (id: string) => {
    const moved = placeNote(id);
    const rank = order.indexOf(id) + 1;
    if (moved) {
      return `You moved this ${moved.direction} from #${moved.from}. What did your ratings not capture?`;
    }
    const tie = tieOf(id);
    if (tie) {
      const others = tie.filter(t => t !== id).map(labelOf).join(' and ');
      return `It tied with ${others} on your ratings. What decided its place?`;
    }
    return rank === 1
      ? 'What makes it the best of the set?'
      : 'What puts it here relative to the ones above and below?';
  };

  // ── Steps ──────────────────────────────────────────────────────────────────

  const readStep = (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>The task</Heading>
        <Text type="supporting" color="secondary">
          This is what each AI model was asked to do.
        </Text>
      </VStack>
      <Card variant="blue" padding={5}>
        <TaskPrompt />
      </Card>
      <VStack gap={3}>
        <Heading level={3}>A good answer…</Heading>
        <List hasDividers>
          {TASK.goodAnswer.map(item => (
            <ListItem
              key={item.label}
              startContent={<Icon icon={CircleCheck} size="md" />}
              label={item.label}
              description={item.detail}
            />
          ))}
        </List>
      </VStack>
      <Banner
        status="info"
        icon={<Icon icon={Lightbulb} size="md" />}
        title={`You'll review ${RESPONSES.length} responses`}
        description="Rate each one on its own first. Then we'll suggest an order from your ratings, and you'll decide the final ranking and explain it."
        collapsible={false}
      />
    </VStack>
  );

  const active = RESPONSES.find(r => r.id === activeId)!;
  const activeIndex = RESPONSES.indexOf(active);
  const nextResponse = RESPONSES[activeIndex + 1];

  const rateStep = (
    <VStack gap={5}>
      <TabList value={activeId} onChange={setActiveId} hasDivider>
        {RESPONSES.map(r => (
          <Tab
            key={r.id}
            value={r.id}
            label={r.label}
            endContent={
              isRated(ratings[r.id]) ? (
                <Icon icon={CircleCheck} size="sm" />
              ) : undefined
            }
          />
        ))}
      </TabList>
      <Collapsible
        defaultIsOpen={false}
        trigger={<Text weight="medium">Task: solve {TASK.prompt.equation}</Text>}>
        <TaskPrompt />
      </Collapsible>
      <ResponseView response={active} />
    </VStack>
  );

  const ratePanel = (
    <LayoutPanel width={400} hasDivider padding={5} label="Rating">
      <VStack gap={5}>
        <RatingPanel
          key={activeId}
          responseLabel={active.label}
          rating={ratings[activeId]}
          onChange={r => setRatings(prev => ({...prev, [activeId]: r}))}
          showErrors={attempted.has(1)}
        />
        <Divider />
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <Text type="supporting" color="secondary">
              {RESPONSES.length - unrated.length} of {RESPONSES.length} rated
            </Text>
          </StackItem>
          {nextResponse ? (
            <Button
              label={`Next: ${nextResponse.label}`}
              variant="secondary"
              onClick={() => setActiveId(nextResponse.id)}
            />
          ) : null}
        </HStack>
      </VStack>
    </LayoutPanel>
  );

  const rankStep = (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={2}>Rank the responses</Heading>
        <Text type="supporting" color="secondary">
          We've put them in a suggested order: correct answers first, then by
          reasoning + clarity. Drag the handles (or select one and use the arrow
          keys) to change it — you have the final say.
        </Text>
      </VStack>

      {openTies.map(group => (
        <Banner
          key={groupKey(group)}
          status={shownErrors(2).length ? 'error' : 'warning'}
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

      <List hasDividers reorderable={reorderable} header={<Text weight="semibold">Best</Text>}>
        {order.map((id, i) => {
          const moved = placeNote(id);
          return (
            <ListItem
              key={id}
              itemKey={id}
              align="start"
              startContent={
                <Text type="large" weight="semibold" color="secondary" hasTabularNumbers>
                  {`#${i + 1}`}
                </Text>
              }
              label={<Text weight="semibold">{labelOf(id)}</Text>}
              description={
                <VStack gap={2}>
                  <RatingTokens id={id} />
                  <HStack gap={1} wrap="wrap">
                    {inOpenTie(id) && <Token size="sm" color="yellow" label="Tie — your call" />}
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
                </VStack>
              }
              endContent={
                <Button
                  label="View"
                  variant="ghost"
                  icon={<Icon icon={Eye} size="sm" />}
                  onClick={() => setViewingId(id)}
                />
              }
            />
          );
        })}
      </List>
      <Text type="supporting" color="secondary">
        Worst
      </Text>
    </VStack>
  );

  const explainStep = (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>Explain your ranking</Heading>
        <Text type="supporting" color="secondary">
          A sentence or two per response. This is what turns your ranking into
          something a model can learn from. Your notes from rating are filled
          in to start you off.
        </Text>
      </VStack>
      {order.map((id, i) => {
        const reason = reasons[id] ?? '';
        const isShort = reason.trim().length < MIN_REASON_LENGTH;
        return (
          <VStack key={id} gap={3}>
            {i > 0 && <Divider />}
            <HStack gap={3} vAlign="center" wrap="wrap">
              <StackItem size="fill">
                <Heading level={3}>{`#${i + 1} · ${labelOf(id)}`}</Heading>
              </StackItem>
              <Button
                label="View response"
                variant="ghost"
                icon={<Icon icon={Eye} size="sm" />}
                onClick={() => setViewingId(id)}
              />
            </HStack>
            <RatingTokens id={id} />
            <TextArea
              label={`Why is it ranked #${i + 1}?`}
              description={reasonPrompt(id)}
              isRequired
              rows={3}
              value={reason}
              onChange={v => setReasons(prev => ({...prev, [id]: v}))}
              status={
                attempted.has(3) && isShort
                  ? {type: 'error', message: 'Write at least a short sentence.'}
                  : undefined
              }
            />
          </VStack>
        );
      })}
    </VStack>
  );

  const doneState = (
    <EmptyState
      icon={<Icon icon={PartyPopper} size="lg" />}
      title="Ranking submitted"
      description={`Final order: ${order.map(labelOf).join(' > ')}. Thank you — your ratings and explanations are saved with this task.`}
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

  const nextLabel = ['Start rating', 'Continue to ranking', 'Confirm ranking', 'Submit ranking'][step];
  const viewing = RESPONSES.find(r => r.id === viewingId);

  return (
    <AppShell mobileNav={false} variant="surface">
      <Layout
        height="fill"
        // Reading + rating side by side needs the room; every other step is a
        // single column of text and controls.
        contentWidth={step === 1 && !isSubmitted ? 1280 : 720}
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
                    status={shownErrors(i).length > 0 ? 'error' : undefined}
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
              : [readStep, rateStep, rankStep, explainStep][step]}
          </LayoutContent>
        }
        end={!isSubmitted && step === 1 ? ratePanel : undefined}
        footer={
          isSubmitted ? undefined : (
            <LayoutFooter>
              <HStack wrap="wrap" gap={3} vAlign="center">
                <StackItem size="fill" style={footerZone}>
                  {shownErrors(step).length > 0 && step !== 3 && (
                    <Text type="supporting" color="secondary">
                      {shownErrors(step)[0]}
                    </Text>
                  )}
                </StackItem>
                <Text type="supporting" color="secondary">
                  {step + 1} of {STEPS.length}
                </Text>
                <StackItem size="fill" style={footerActionsZone}>
                  <HStack wrap="wrap" gap={3} hAlign="end">
                    <Button
                      label="Back"
                      variant="secondary"
                      isDisabled={step === 0}
                      onClick={() => setStep(s => Math.max(0, s - 1))}
                    />
                    <Button
                      label={nextLabel}
                      variant="primary"
                      onClick={goNext}
                    />
                  </HStack>
                </StackItem>
              </HStack>
            </LayoutFooter>
          )
        }
      />
      <Dialog
        isOpen={viewing !== undefined}
        onOpenChange={open => !open && setViewingId(null)}
        width={720}>
        {viewing && (
          <Layout
            header={
              <DialogHeader
                title={viewing.label}
                onOpenChange={() => setViewingId(null)}
              />
            }
            content={
              <LayoutContent>
                <VStack gap={4}>
                  <RatingTokens id={viewing.id} />
                  <ResponseView response={viewing} />
                </VStack>
              </LayoutContent>
            }
          />
        )}
      </Dialog>
    </AppShell>
  );
}
