// Step 5: the payoff. A ranked shortlist for the cycle, plus a summary the PM
// shares with the team at planning. The AI's list is a starting point: the PM
// can ask for more suggestions or add any backlog issue by hand.

import {useMemo, useState} from 'react';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Card} from '@astryxdesign/core/Card';
import {Token} from '@astryxdesign/core/Token';
import {Icon} from '@astryxdesign/core/Icon';
import {Button} from '@astryxdesign/core/Button';
import {Typeahead, createStaticSource} from '@astryxdesign/core/Typeahead';
import {Sparkles} from 'lucide-react';

import {
  BACKLOG_ISSUES,
  CANDIDATES,
  CYCLE_CAPACITY,
  MORE_CANDIDATES,
  PAST_CYCLE_POINTS,
  TEAM,
  type Candidate,
  type Suggestion,
} from './data';
import type {KeepNote} from './index';

const KEPT_POINTS = 2;

interface IssueOption {
  id: string;
  label: string;
  issue: Candidate;
}

export function PlanStep({
  keptSuggestions,
  keepNotes,
  removedPriorities,
  cyclePicks,
  onCyclePick,
  addedIds,
  onAdd,
  isMoreShown,
  onShowMore,
  reviewSummary,
  isApplied,
  backlogSize,
}: {
  keptSuggestions: Suggestion[];
  keepNotes: Record<string, KeepNote>;
  removedPriorities: string[];
  cyclePicks: Record<string, boolean>;
  onCyclePick: (id: string, isPicked: boolean) => void;
  addedIds: string[];
  onAdd: (id: string) => void;
  isMoreShown: boolean;
  onShowMore: () => void;
  reviewSummary: string;
  isApplied: boolean;
  backlogSize: number;
}) {
  // Issues kept open in review come first: someone just confirmed they matter.
  const fromReview: Candidate[] = keptSuggestions.map(s => ({
    id: s.id,
    title: s.title,
    project: s.project,
    points: KEPT_POINTS,
    why: `Kept in review: ${keepNotes[s.id]?.reason.toLowerCase() ?? 'still relevant'}`,
    isSuggested: true,
  }));
  const isInPriorities = (c: Candidate) => !removedPriorities.includes(c.project);
  const ranked = [
    ...fromReview,
    ...CANDIDATES.filter(isInPriorities),
    ...(isMoreShown ? MORE_CANDIDATES.filter(isInPriorities) : []),
  ];
  // Issues the PM added by hand sit right under the search, newest first.
  const added = addedIds
    .map(id => BACKLOG_ISSUES.find(c => c.id === id))
    .filter((c): c is Candidate => Boolean(c))
    .reverse();
  const candidates = [...ranked, ...added];

  const isAdded = (c: Candidate) => addedIds.includes(c.id);
  const isPicked = (c: Candidate) =>
    cyclePicks[c.id] ?? (c.isSuggested || isAdded(c));
  const planned = candidates.filter(isPicked);
  const points = planned.reduce((n, c) => n + c.points, 0);
  const isOver = points > CYCLE_CAPACITY;

  // Search covers the backlog, minus what is already on the list.
  const shownIds = candidates.map(c => c.id).join(',');
  const searchSource = useMemo(
    () =>
      createStaticSource<IssueOption>(
        BACKLOG_ISSUES.filter(c => !shownIds.split(',').includes(c.id)).map(
          issue => ({id: issue.id, label: `${issue.id} · ${issue.title}`, issue}),
        ),
        {keywords: item => [item.issue.project]},
      ),
    [shownIds],
  );
  // The field clears after each pick, ready for the next one.
  const [searchKey, setSearchKey] = useState(0);

  return (
    <VStack gap={6}>
      <Card variant="muted">
        <VStack gap={2}>
          <Text type="supporting" color="secondary">
            Summary for the team
          </Text>
          <Text>
            Backlog review before {TEAM.cycle}:{' '}
            {isApplied ? reviewSummary : 'no changes applied yet'}. The backlog
            is now {backlogSize} issues.
            {removedPriorities.length > 0
              ? ` ${removedPriorities.join(', ')} removed from priorities.`
              : ''}
          </Text>
        </VStack>
      </Card>

      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={2}>{TEAM.cycle} shortlist</Heading>
          <Text color="secondary">
            Ranked by fit with your priorities and customer demand. Checked
            issues go into the cycle.
          </Text>
        </VStack>
        <ProgressBar
          label={`Cycle capacity: ${points} of ${CYCLE_CAPACITY} points`}
          value={points}
          max={CYCLE_CAPACITY}
          variant={isOver ? 'warning' : 'accent'}
          hasValueLabel
          formatValueLabel={(v, max) => `${v} / ${max} pts`}
        />
        <Text type="supporting" color="secondary">
          {isOver
            ? `Over capacity by ${points - CYCLE_CAPACITY} points. Consider moving a lower-ranked issue out. `
            : ''}
          Capacity is the average your team finished in its last{' '}
          {PAST_CYCLE_POINTS.length} cycles ({PAST_CYCLE_POINTS.join(', ')}{' '}
          points).
        </Text>
      </VStack>

      <VStack gap={3}>
            <Typeahead<IssueOption>
              width={480}
              key={searchKey}
              label="Add an issue from the backlog"
              placeholder="Search by title, ID or project"
              startIcon="search"
              searchSource={searchSource}
              hasEntriesOnFocus
              value={null}
              onChange={item => {
                if (!item) return;
                onAdd(item.issue.id);
                setSearchKey(k => k + 1);
              }}
            />

        <List hasDividers>
          {[...added, ...ranked].map(c => (
            <ListItem
              key={c.id}
              label={isAdded(c) ? c.title : `${ranked.indexOf(c) + 1}. ${c.title}`}
              description={`${c.id} · ${c.project} · ${c.why}`}
              startContent={
                <CheckboxInput
                  label={`Add ${c.id} to the cycle`}
                  isLabelHidden
                  value={isPicked(c)}
                  onChange={isChecked => onCyclePick(c.id, isChecked)}
                />
              }
              endContent={
                <HStack gap={3} vAlign="center">
                  {c.isSuggested && (
                    <Token
                      size="sm"
                      label="Suggested"
                      color="purple"
                      icon={<Icon icon={Sparkles} size="sm" />}
                    />
                  )}
                  {isAdded(c) && (
                    <Token size="sm" label="Added by you" color="blue" />
                  )}
                  <Text color="secondary" hasTabularNumbers>
                    {c.isAiEstimate ? `~${c.points} pts (AI estimate)` : `${c.points} pts`}
                  </Text>
                </HStack>
              }
            />
          ))}
        </List>

        {!isMoreShown && (
          <HStack>
            <Button
              label={`Show ${MORE_CANDIDATES.length} more suggestions`}
              variant="ghost"
              icon={<Icon icon={Sparkles} size="sm" />}
              onClick={onShowMore}
            />
          </HStack>
        )}
      </VStack>
    </VStack>
  );
}
