// Backlog Review prototype: a PM prepares for cycle planning by reviewing
// AI suggestions to clean up the backlog, then plans from a ranked shortlist.
//
// Frame: AppShell (side nav) > Layout
//   header: title + stepper | content: the current step | end: issue
//   inspector (review step only) | footer: back / continue actions.

import {useMemo, useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
  StackItem,
  VStack,
} from '@astryxdesign/core/Layout';
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import {NavIcon} from '@astryxdesign/core/NavIcon';
import {Icon} from '@astryxdesign/core/Icon';
import {Divider} from '@astryxdesign/core/Divider';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Step, Stepper} from '@astryxdesign/core/Stepper';
import {useToast} from '@astryxdesign/core/Toast';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {
  CircleDot,
  FolderKanban,
  Inbox,
  Layers,
  RefreshCw,
  Settings,
  Sparkles,
  User,
} from 'lucide-react';

import {
  LEAVES_BACKLOG,
  PRIORITIES,
  SUGGESTIONS,
  TEAM,
  getCategories,
  type Category,
  type CategoryKey,
  type Suggestion,
} from './data';
import {OverviewStep} from './OverviewStep';
import {PrioritiesStep} from './PrioritiesStep';
import {ReviewList, ReviewInspector, KeepOpenDialog} from './ReviewStep';
import {ApplyStep} from './ApplyStep';
import {PlanStep} from './PlanStep';

export type Decision = 'accept' | 'keep';

export interface KeepNote {
  reason: string;
  note: string;
}

const STEPS = [
  {label: 'Overview', description: 'See what the AI found'},
  {label: 'Priorities', description: 'Confirm current goals'},
  {label: 'Review', description: 'Decide on suggestions'},
  {label: 'Apply', description: 'Commit and notify'},
  {label: 'Plan', description: 'Shortlist for the cycle'},
];

// Toasts sit above the pinned footer so they never cover its main action.
const FOOTER_HEIGHT = 72;

export default function BacklogReview() {
  return (
    <LayerProvider inset={{blockEnd: FOOTER_HEIGHT}}>
      <BacklogReviewPage />
    </LayerProvider>
  );
}

function BacklogReviewPage() {
  const showToast = useToast();
  const [step, setStep] = useState(0);
  const [isIntroDismissed, setIsIntroDismissed] = useState(false);
  const [removedPriorityIds, setRemovedPriorityIds] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>(SUGGESTIONS);
  // Only the first category starts open; the PM opens the rest as they go.
  const [openSections, setOpenSections] = useState<CategoryKey[]>(['done']);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [keepNotes, setKeepNotes] = useState<Record<string, KeepNote>>({});
  // No issue is open in the side panel until the PM clicks a row.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [keepDialogId, setKeepDialogId] = useState<string | null>(null);
  const [notifyReporters, setNotifyReporters] = useState(true);
  const [isApplied, setIsApplied] = useState(false);
  // Only the PM's own changes to the shortlist are stored; every other
  // candidate follows the AI's suggestion, including issues kept in review.
  const [cyclePicks, setCyclePicks] = useState<Record<string, boolean>>({});
  // Backlog issues the PM added to the shortlist by hand.
  const [planAddedIds, setPlanAddedIds] = useState<string[]>([]);
  const [isMoreShown, setIsMoreShown] = useState(false);

  const removedPriorities = PRIORITIES.filter(p =>
    removedPriorityIds.includes(p.id),
  );
  // Removing a priority moves its issues into "Not linked to current priorities".
  const inPlay = useMemo(
    () =>
      suggestions.filter(
        s => !s.priorityId || removedPriorityIds.includes(s.priorityId),
      ),
    [suggestions, removedPriorityIds],
  );
  const categories = useMemo(() => getCategories(inPlay), [inPlay]);
  const accepted = inPlay.filter(s => decisions[s.id] === 'accept');
  const kept = inPlay.filter(s => decisions[s.id] === 'keep');
  const leftBacklog = accepted.filter(s => LEAVES_BACKLOG.includes(s.category));

  const decide = (id: string, decision: Decision | null) => {
    setDecisions(prev => {
      const next = {...prev};
      if (decision) {
        next[id] = decision;
      } else {
        delete next[id];
      }
      return next;
    });
  };

  const acceptMany = (category: Category, ids: string[]) => {
    if (ids.length === 0) return;
    setDecisions(prev => {
      const next = {...prev};
      ids.forEach(id => {
        next[id] = 'accept';
      });
      return next;
    });
    showToast({
      body: `${ids.length} issue${ids.length === 1 ? '' : 's'} marked "${category.pending}"`,
      uniqueID: 'bulk-accept',
      endContent: (
        <Button
          label="Undo"
          size="sm"
          variant="ghost"
          onClick={() =>
            setDecisions(prev => {
              const next = {...prev};
              ids.forEach(id => delete next[id]);
              return next;
            })
          }
        />
      ),
    });
  };

  // Keeping a suggestion teaches the AI: similar open suggestions in the same
  // category and project lose confidence and say why.
  const keepOpen = (id: string, keepNote: KeepNote, learning: string) => {
    const keptIssue = suggestions.find(s => s.id === id);
    if (!keptIssue) return;
    decide(id, 'keep');
    setKeepNotes(prev => ({...prev, [id]: keepNote}));
    const similar = inPlay
      .filter(
        s =>
          s.id !== id &&
          !decisions[s.id] &&
          s.category === keptIssue.category &&
          s.project === keptIssue.project &&
          !s.learnedNote,
      )
      .slice(0, 2)
      .map(s => s.id);
    setSuggestions(prev =>
      prev.map(s =>
        similar.includes(s.id)
          ? {
              ...s,
              confidence: 'medium',
              learnedNote: `You kept ${id} (${keepNote.reason.toLowerCase()}). This one looks similar, so check it first.`,
            }
          : s,
      ),
    );
    setKeepDialogId(null);
    showToast({
      body:
        similar.length > 0
          ? `Got it. I'll be more careful with ${learning}. Lowered confidence on ${similar.length} similar suggestion${similar.length === 1 ? '' : 's'}.`
          : `Got it. I'll be more careful with ${learning}.`,
      uniqueID: 'learned',
    });
  };

  const restorePriority = (id: string) =>
    setRemovedPriorityIds(prev => prev.filter(other => other !== id));

  const removePriority = (id: string) => {
    const priority = PRIORITIES.find(p => p.id === id);
    if (!priority) return;
    setRemovedPriorityIds(prev => [...prev, id]);
    showToast({
      body: `${priority.name} removed. Its ${priority.issueCount} issues moved to "Not linked to current priorities".`,
      uniqueID: `removed-${id}`,
      endContent: (
        <Button
          label="Undo"
          size="sm"
          variant="ghost"
          onClick={() => restorePriority(id)}
        />
      ),
    });
  };

  const apply = () => {
    setIsApplied(true);
    showToast({
      body: `${accepted.length} changes applied${notifyReporters ? ' and reporters notified' : ''}`,
      uniqueID: 'applied',
      endContent: (
        <Button
          label="Undo"
          size="sm"
          variant="ghost"
          onClick={() => setIsApplied(false)}
        />
      ),
    });
  };

  const selected = inPlay.find(s => s.id === selectedId) ?? null;
  const selectedCategory = categories.find(c => c.key === selected?.category);
  const keepDialogIssue = inPlay.find(s => s.id === keepDialogId) ?? null;
  const keepDialogCategory = categories.find(
    c => c.key === keepDialogIssue?.category,
  );
  const decidedCount = accepted.length + kept.length;
  const newBacklogSize = TEAM.backlogSize - (isApplied ? leftBacklog.length : 0);

  // One line per action for the team summary, e.g. "3 merged".
  const reviewSummary = [
    ...categories
      .map(c => ({
        c,
        n: accepted.filter(s => s.category === c.key).length,
      }))
      .filter(({n}) => n > 0)
      .map(({c, n}) =>
        c.key === 'clarify'
          ? `${n} sent back to reporters with questions`
          : `${n} ${c.applied.toLowerCase()}${c.key === 'done' ? ' as done' : c.key === 'obsolete' ? ' as obsolete' : ''}`,
      ),
    `${kept.length} kept with reasons`,
  ].join(', ');

  const openCategory = (key?: CategoryKey) => {
    if (key) {
      setOpenSections(prev => (prev.includes(key) ? prev : [...prev, key]));
    }
    setStep(1);
  };

  const footer = (() => {
    switch (step) {
      case 0:
        return (
          <Button
            label="Start review"
            variant="primary"
            onClick={() => setStep(1)}
          />
        );
      case 1:
        return (
          <Button
            label="Priorities look right"
            variant="primary"
            onClick={() => setStep(2)}
          />
        );
      case 2:
        return (
          <Button
            label={
              decidedCount > 0
                ? `Review ${decidedCount} change${decidedCount === 1 ? '' : 's'}`
                : 'Skip to summary'
            }
            variant="primary"
            onClick={() => setStep(3)}
          />
        );
      case 3:
        return isApplied ? (
          <Button
            label="Continue to planning"
            variant="primary"
            onClick={() => setStep(4)}
          />
        ) : (
          <Button
            label={`Apply ${accepted.length} change${accepted.length === 1 ? '' : 's'}`}
            variant="primary"
            isDisabled={accepted.length === 0}
            onClick={apply}
          />
        );
      default:
        return (
          <Button
            label="Share with team"
            variant="primary"
            onClick={() =>
              showToast({
                body: 'Review summary and shortlist added to the Cycle 24 planning doc',
                uniqueID: 'shared',
              })
            }
          />
        );
    }
  })();

  const progressText = [
    `${decidedCount} of ${inPlay.length} decided`,
    `${accepted.length} to apply · ${kept.length} kept`,
  ];

  return (
    <AppShell
      contentPadding={0}
      sideNav={
        <SideNav
          header={
            <SideNavHeading
              heading="Acme · Payments"
              icon={<NavIcon icon={<Icon icon={Layers} size="sm" />} />}
              headingHref="#"
            />
          }
          footer={
            <SideNavSection title="Account" isHeaderHidden>
              <SideNavItem label="Settings" icon={Settings} href="#" />
              <SideNavItem label={`${TEAM.pm} (PM)`} icon={User} href="#" />
            </SideNavSection>
          }>
          <SideNavSection title="Workspace" isHeaderHidden>
            <SideNavItem label="Inbox" icon={Inbox} href="#" />
            <SideNavItem label="My issues" icon={CircleDot} href="#" />
          </SideNavSection>
          <Divider />
          <SideNavSection title="Payments team">
            <SideNavItem
              label="Backlog"
              icon={Layers}
              href="#"
              collapsible={{defaultIsCollapsed: false}}>
              <SideNavItem
                label="Backlog review"
                icon={Sparkles}
                isSelected
                href="#"
                endContent={<Badge label="New" variant="purple" />}
              />
            </SideNavItem>
            <SideNavItem label="Cycles" icon={RefreshCw} href="#" />
            <SideNavItem label="Projects" icon={FolderKanban} href="#" />
          </SideNavSection>
        </SideNav>
      }>
      <Layout
        height="fill"
        header={
          <LayoutHeader hasDivider>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={1}>Backlog review</Heading>
                <Text color="secondary">
                  Prep for {TEAM.cycle} planning · {TEAM.planningDate}
                </Text>
              </VStack>
              <Stepper
                activeStep={step}
                onStepClick={setStep}
                label="Backlog review steps"
                density="compact">
                {STEPS.map((s, i) => (
                  <Step
                    key={s.label}
                    step={i}
                    label={s.label}
                    description={s.description}
                  />
                ))}
              </Stepper>
            </VStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent padding={step === 2 ? 0 : 6} role="main">
            {step === 0 && (
              <OverviewStep
                categories={categories}
                onReview={openCategory}
                isIntroDismissed={isIntroDismissed}
                onDismissIntro={() => setIsIntroDismissed(true)}
              />
            )}
            {step === 1 && (
              <PrioritiesStep
                removedIds={removedPriorityIds}
                onRemove={removePriority}
                onRestore={restorePriority}
              />
            )}
            {step === 2 && (
              <ReviewList
                suggestions={inPlay}
                categories={categories}
                decisions={decisions}
                selectedId={selectedId}
                openSections={openSections}
                onOpenSectionsChange={setOpenSections}
                onSelect={setSelectedId}
                onAcceptMany={acceptMany}
              />
            )}
            {step === 3 && (
              <ApplyStep
                suggestions={inPlay}
                decisions={decisions}
                keepNotes={keepNotes}
                categories={categories}
                notifyReporters={notifyReporters}
                onNotifyChange={setNotifyReporters}
                isApplied={isApplied}
                backlogSize={newBacklogSize}
              />
            )}
            {step === 4 && (
              <PlanStep
                keptSuggestions={kept}
                reviewSummary={reviewSummary}
                addedIds={planAddedIds}
                onAdd={id => {
                  setPlanAddedIds(prev => (prev.includes(id) ? prev : [...prev, id]));
                }}
                isMoreShown={isMoreShown}
                onShowMore={() => setIsMoreShown(true)}
                keepNotes={keepNotes}
                removedPriorities={removedPriorities.map(p => p.name)}
                cyclePicks={cyclePicks}
                onCyclePick={(id, isPicked) =>
                  setCyclePicks(prev => ({...prev, [id]: isPicked}))
                }
                isApplied={isApplied}
                backlogSize={newBacklogSize}
              />
            )}
          </LayoutContent>
        }
        end={
          step === 2 && selected && selectedCategory ? (
            <LayoutPanel
              width={400}
              hasDivider
              isScrollable
              padding={5}
              role="complementary"
              label="Suggestion details">
              <ReviewInspector
                suggestion={selected}
                category={selectedCategory}
                decision={decisions[selected.id]}
                keepNote={keepNotes[selected.id]}
                notifyReporters={notifyReporters}
                onNotifyChange={setNotifyReporters}
                onAccept={() => decide(selected.id, 'accept')}
                onKeep={() => setKeepDialogId(selected.id)}
                onUndo={() => decide(selected.id, null)}
                onDismiss={() => setSelectedId(null)}
              />
            </LayoutPanel>
          ) : undefined
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} vAlign="center">
              {step > 0 && (
                <Button
                  label="Back"
                  variant="ghost"
                  onClick={() => setStep(step - 1)}
                />
              )}
              <StackItem size="fill">
                {step === 2 && (
                  <Text color="secondary">{progressText.join(' · ')}</Text>
                )}
              </StackItem>
              {footer}
            </HStack>
          </LayoutFooter>
        }
      />
      {keepDialogIssue && keepDialogCategory && (
        <KeepOpenDialog
          key={keepDialogIssue.id}
          suggestion={keepDialogIssue}
          category={keepDialogCategory}
          onCancel={() => setKeepDialogId(null)}
          onConfirm={keepOpen}
        />
      )}
    </AppShell>
  );
}
