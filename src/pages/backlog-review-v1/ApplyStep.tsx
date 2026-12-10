// Step 5: the PM checks every change before it happens, decides who is
// notified, and applies. Everything stays reversible.

import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Card} from '@astryxdesign/core/Card';
import {Banner} from '@astryxdesign/core/Banner';
import {Token} from '@astryxdesign/core/Token';
import {Grid} from '@astryxdesign/core/Grid';

import {TEAM, type Category, type DoneSuggestion} from './data';
import type {Decision, KeepNote} from './index';

function Count({label, value}: {label: string; value: number}) {
  return (
    <Card>
      <VStack gap={1}>
        <Text color="secondary">{label}</Text>
        <Heading level={2}>{value}</Heading>
      </VStack>
    </Card>
  );
}

export function ApplyStep({
  suggestions,
  decisions,
  keepNotes,
  categories,
  notifyReporters,
  onNotifyChange,
  isApplied,
  backlogSize,
}: {
  suggestions: DoneSuggestion[];
  decisions: Record<string, Decision>;
  keepNotes: Record<string, KeepNote>;
  categories: Category[];
  notifyReporters: boolean;
  onNotifyChange: (value: boolean) => void;
  isApplied: boolean;
  backlogSize: number;
}) {
  const closed = suggestions.filter(s => decisions[s.id] === 'close');
  const kept = suggestions.filter(s => decisions[s.id] === 'keep');
  const undecided = suggestions.filter(s => !decisions[s.id]);
  const otherCategories = categories.filter(c => c.key !== 'done');
  const rolledOver =
    undecided.length + otherCategories.reduce((n, c) => n + c.count, 0);
  const reporters = Array.from(new Set(closed.map(s => s.reporter)));

  return (
    <VStack gap={6}>
      {isApplied ? (
        <Banner
          status="success"
          title={`Applied. The backlog is down to ${backlogSize} issues.`}
          description="Every change is in the activity log and can be undone for 30 days."
          collapsible={false}
        />
      ) : (
        <VStack gap={1}>
          <Heading level={2}>Check your changes before applying</Heading>
          <Text color="secondary">
            Nothing has changed yet. Every change is logged and can be undone
            for 30 days.
          </Text>
        </VStack>
      )}

      <Grid columns={{minWidth: 160, max: 3}} gap={4}>
        <Count label="Close as done" value={closed.length} />
        <Count label="Kept open, with reasons" value={kept.length} />
        <Count label="Roll over to next review" value={rolledOver} />
      </Grid>

      {closed.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Close as done</Heading>
          <List hasDividers density="compact">
            {closed.map(s => (
              <ListItem
                key={s.id}
                label={s.title}
                description={`${s.id} · ${s.evidence[0]?.label ?? s.reason}`}
                endContent={
                  <Token
                    size="sm"
                    label={isApplied ? 'Closed' : 'Will close'}
                    color="green"
                  />
                }
              />
            ))}
          </List>
        </VStack>
      )}

      {kept.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Kept open</Heading>
          <List hasDividers density="compact">
            {kept.map(s => (
              <ListItem
                key={s.id}
                label={s.title}
                description={`${s.id} · ${keepNotes[s.id]?.reason ?? 'Kept'}${
                  keepNotes[s.id]?.note ? `: ${keepNotes[s.id]?.note}` : ''
                }`}
                endContent={<Token size="sm" label="Added to shortlist" color="blue" />}
              />
            ))}
          </List>
        </VStack>
      )}

      <VStack gap={2}>
        <Heading level={3}>Not reviewed this time</Heading>
        <List hasDividers density="compact">
          {undecided.length > 0 && (
            <ListItem
              label="Likely already done"
              description={`${undecided.length} undecided suggestions stay pending`}
            />
          )}
          {otherCategories.map(c => (
            <ListItem
              key={c.key}
              label={c.label}
              description={`${c.count} suggestions roll over to the next review`}
            />
          ))}
        </List>
      </VStack>

      {closed.length > 0 && (
        <VStack gap={3}>
          <Heading level={3}>Who hears about it</Heading>
          <CheckboxInput
            label={`Notify reporters (${reporters.length})`}
            description={reporters.join(', ')}
            value={notifyReporters}
            onChange={onNotifyChange}
            isDisabled={isApplied}
          />
          {notifyReporters && (
            <Card variant="muted">
              <VStack gap={2}>
                <Text type="supporting" color="secondary">
                  Message preview
                </Text>
                <Text>
                  Hi {closed[0].reporter.split(' ')[0]}, {closed[0].id} "
                  {closed[0].title}" was closed as done during {TEAM.name}{' '}
                  backlog review. It was fixed by{' '}
                  {closed[0].evidence[0]?.label.split(' ·')[0] ?? 'recent work'}
                  . If it still happens, reply and it will reopen.
                </Text>
              </VStack>
            </Card>
          )}
          <HStack>
            <StackItem size="fill">
              <Text type="supporting" color="secondary">
                Your team sees a summary of these changes at {TEAM.cycle}{' '}
                planning.
              </Text>
            </StackItem>
          </HStack>
        </VStack>
      )}
    </VStack>
  );
}
