// Step 6: the payoff. A ranked shortlist for the cycle, plus a summary the PM
// shares with the team at planning.

import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Card} from '@astryxdesign/core/Card';
import {Token} from '@astryxdesign/core/Token';
import {Icon} from '@astryxdesign/core/Icon';
import {Sparkles} from 'lucide-react';

import {
  CANDIDATES,
  CYCLE_CAPACITY,
  TEAM,
  type Candidate,
  type DoneSuggestion,
} from './data';
import type {KeepNote} from './index';

const KEPT_POINTS = 2;

export function PlanStep({
  keptSuggestions,
  keepNotes,
  removedPriorities,
  cyclePicks,
  onCyclePick,
  closedCount,
  backlogSize,
}: {
  keptSuggestions: DoneSuggestion[];
  keepNotes: Record<string, KeepNote>;
  removedPriorities: string[];
  cyclePicks: Record<string, boolean>;
  onCyclePick: (id: string, isPicked: boolean) => void;
  closedCount: number;
  backlogSize: number;
}) {
  // Issues kept open in review come first: someone just confirmed they matter.
  const fromReview: Candidate[] = keptSuggestions.map(s => ({
    id: s.id,
    title: s.title,
    project: s.project,
    points: KEPT_POINTS,
    why: `Kept open in review: ${keepNotes[s.id]?.reason.toLowerCase() ?? 'still relevant'}`,
    isSuggested: true,
  }));
  const candidates = [
    ...fromReview,
    ...CANDIDATES.filter(c => !removedPriorities.includes(c.project)),
  ];
  const isPicked = (c: Candidate) => cyclePicks[c.id] ?? c.isSuggested;
  const planned = candidates.filter(isPicked);
  const points = planned.reduce((n, c) => n + c.points, 0);
  const isOver = points > CYCLE_CAPACITY;

  return (
    <VStack gap={6}>
      <Card variant="muted">
        <VStack gap={2}>
          <Text type="supporting" color="secondary">
            Summary for the team
          </Text>
          <Text>
            Backlog review before {TEAM.cycle}: {closedCount} issues closed as
            already done, {keptSuggestions.length} kept open with reasons. The
            backlog is now {backlogSize} issues.
            {removedPriorities.length > 0
              ? ` ${removedPriorities.join(', ')} removed from priorities.`
              : ''}
          </Text>
        </VStack>
      </Card>

      <VStack gap={3}>
        <HStack gap={3} vAlign="end" wrap="wrap">
          <StackItem size="fill">
            <VStack gap={1}>
              <Heading level={2}>{TEAM.cycle} shortlist</Heading>
              <Text color="secondary">
                Ranked by fit with your priorities and customer demand. Checked
                issues go into the cycle.
              </Text>
            </VStack>
          </StackItem>
        </HStack>
        <ProgressBar
          label={`Cycle capacity: ${points} of ${CYCLE_CAPACITY} points`}
          value={points}
          max={CYCLE_CAPACITY}
          variant={isOver ? 'warning' : 'accent'}
          hasValueLabel
          formatValueLabel={(v, max) => `${v} / ${max} pts`}
        />
        {isOver && (
          <Text color="secondary">
            Over capacity by {points - CYCLE_CAPACITY} points. Consider moving
            a lower-ranked issue out.
          </Text>
        )}
      </VStack>

      <List hasDividers>
        {candidates.map((c, i) => (
          <ListItem
            key={c.id}
            label={`${i + 1}. ${c.title}`}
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
                <Text color="secondary" hasTabularNumbers>
                  {c.points} pts
                </Text>
              </HStack>
            }
          />
        ))}
      </List>
    </VStack>
  );
}
