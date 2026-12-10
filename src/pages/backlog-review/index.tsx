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
  CATEGORIES,
  DONE_SUGGESTIONS,
  PRIORITIES,
  TEAM,
  type DoneSuggestion,
} from './data';
import {OverviewStep} from './OverviewStep';
import {PrioritiesStep} from './PrioritiesStep';
import {ReviewList, ReviewInspector, KeepOpenDialog} from './ReviewStep';
import {ApplyStep} from './ApplyStep';
import {PlanStep} from './PlanStep';

export type Decision = 'close' | 'keep';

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
  const [suggestions, setSuggestions] =
    useState<DoneSuggestion[]>(DONE_SUGGESTIONS);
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

  const removedPriorities = PRIORITIES.filter(p =>
    removedPriorityIds.includes(p.id),
  );
  const closedIds = suggestions
    .filter(s => decisions[s.id] === 'close')
    .map(s => s.id);
  const keptIds = suggestions
    .filter(s => decisions[s.id] === 'keep')
    .map(s => s.id);

  // Removing a priority moves its issues into "Not linked to current priorities".
  const categories = useMemo(
    () =>
      CATEGORIES.map(c =>
        c.key === 'unlinked'
          ? {
              ...c,
              count:
                c.count +
                removedPriorities.reduce((n, p) => n + p.issueCount, 0),
            }
          : c,
      ),
    [removedPriorities],
  );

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

  const closeMany = (ids: string[]) => {
    setDecisions(prev => {
      const next = {...prev};
      ids.forEach(id => {
        next[id] = 'close';
      });
      return next;
    });
    showToast({
      body: `${ids.length} issue${ids.length === 1 ? '' : 's'} marked to close as done`,
      uniqueID: 'bulk-close',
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

  // Keeping an issue open teaches the AI: similar open suggestions in the same
  // project lose confidence and say why.
  const keepOpen = (id: string, keepNote: KeepNote, learning: string) => {
    const kept = suggestions.find(s => s.id === id);
    if (!kept) return;
    decide(id, 'keep');
    setKeepNotes(prev => ({...prev, [id]: keepNote}));
    const similar = suggestions
      .filter(
        s =>
          s.id !== id &&
          !decisions[s.id] &&
          s.project === kept.project &&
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
              learnedNote: `You kept ${id} open (${keepNote.reason.toLowerCase()}). This one looks similar, so check it before closing.`,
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
      body: `${closedIds.length} issues closed${notifyReporters ? ' and reporters notified' : ''}`,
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

  const selected = suggestions.find(s => s.id === selectedId) ?? null;
  const keepDialogIssue = suggestions.find(s => s.id === keepDialogId) ?? null;
  const decidedCount = closedIds.length + keptIds.length;
  const newBacklogSize = TEAM.backlogSize - (isApplied ? closedIds.length : 0);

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
            label={`Apply ${closedIds.length} change${closedIds.length === 1 ? '' : 's'}`}
            variant="primary"
            isDisabled={closedIds.length === 0}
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
    `${decidedCount} of ${suggestions.length} decided in this category`,
    `${closedIds.length} to close · ${keptIds.length} kept open`,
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
                onReview={() => setStep(1)}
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
                suggestions={suggestions}
                decisions={decisions}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onCloseMany={closeMany}
              />
            )}
            {step === 3 && (
              <ApplyStep
                suggestions={suggestions}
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
                keptSuggestions={suggestions.filter(
                  s => decisions[s.id] === 'keep',
                )}
                keepNotes={keepNotes}
                removedPriorities={removedPriorities.map(p => p.name)}
                cyclePicks={cyclePicks}
                onCyclePick={(id, isPicked) =>
                  setCyclePicks(prev => ({...prev, [id]: isPicked}))
                }
                closedCount={isApplied ? closedIds.length : 0}
                backlogSize={newBacklogSize}
              />
            )}
          </LayoutContent>
        }
        end={
          step === 2 && selected ? (
            <LayoutPanel
              width={400}
              hasDivider
              isScrollable
              padding={5}
              role="complementary"
              label="Suggestion details">
              <ReviewInspector
                suggestion={selected}
                decision={decisions[selected.id]}
                keepNote={keepNotes[selected.id]}
                notifyReporters={notifyReporters}
                onNotifyChange={setNotifyReporters}
                onClose={() => decide(selected.id, 'close')}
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
      {keepDialogIssue && (
        <KeepOpenDialog
          suggestion={keepDialogIssue}
          onCancel={() => setKeepDialogId(null)}
          onConfirm={keepOpen}
        />
      )}
    </AppShell>
  );
}
