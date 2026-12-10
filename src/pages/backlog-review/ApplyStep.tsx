// Step 4: the PM checks every change before it happens, grouped by action,
// decides who is notified, and applies. Everything stays reversible.

import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Card} from '@astryxdesign/core/Card';
import {Banner} from '@astryxdesign/core/Banner';
import {Token} from '@astryxdesign/core/Token';
import {Grid} from '@astryxdesign/core/Grid';
import {Badge} from '@astryxdesign/core/Badge';

import {
  NOTIFIES_REPORTER,
  TEAM,
  type Category,
  type Suggestion,
} from './data';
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

const GROUP_TITLE: Record<string, string> = {
  duplicates: 'Merge into the main issue',
  clarify: 'Ask reporters for details',
};

function changeDescription(s: Suggestion) {
  if (s.duplicateOf) return `${s.id} · Into ${s.duplicateOf.id}: ${s.duplicateOf.title}`;
  if (s.question) return `${s.id} · Question to ${s.reporter}`;
  if (s.category === 'done') return `${s.id} · ${s.evidence[0]?.label ?? s.reason}`;
  return `${s.id} · ${s.reason}`;
}

function messagePreview(s: Suggestion) {
  const name = s.reporter.split(' ')[0];
  switch (s.category) {
    case 'done':
      return `Hi ${name}, ${s.id} "${s.title}" was closed as done during ${TEAM.name} backlog review. It was fixed by ${s.evidence[0]?.label.split(' ·')[0] ?? 'recent work'}. If it still happens, reply and it will reopen.`;
    case 'duplicates':
      return `Hi ${name}, ${s.id} "${s.title}" was merged into ${s.duplicateOf?.id} "${s.duplicateOf?.title}". Your comments moved with it, so follow that issue for updates.`;
    default:
      return `Hi ${name}, ${s.id} "${s.title}" was closed during ${TEAM.name} backlog review: ${s.reason.toLowerCase()}. If you still need it, reply and it will reopen.`;
  }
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
  suggestions: Suggestion[];
  decisions: Record<string, Decision>;
  keepNotes: Record<string, KeepNote>;
  categories: Category[];
  notifyReporters: boolean;
  onNotifyChange: (value: boolean) => void;
  isApplied: boolean;
  backlogSize: number;
}) {
  const accepted = suggestions.filter(s => decisions[s.id] === 'accept');
  const kept = suggestions.filter(s => decisions[s.id] === 'keep');
  const undecided = suggestions.filter(s => !decisions[s.id]);
  const notified = accepted.filter(s => NOTIFIES_REPORTER.includes(s.category));
  const questions = accepted.filter(s => s.category === 'clarify');
  const reporters = Array.from(new Set(notified.map(s => s.reporter)));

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
        <Count label="Changes to apply" value={accepted.length} />
        <Count label="Kept, with reasons" value={kept.length} />
        <Count label="Roll over to next review" value={undecided.length} />
      </Grid>

      {categories.map(category => {
        const items = accepted.filter(s => s.category === category.key);
        if (items.length === 0) return null;
        return (
          <VStack gap={2} key={category.key}>
            <HStack gap={2} vAlign="center">
              <Heading level={3}>
                {GROUP_TITLE[category.key] ?? category.action}
              </Heading>
              <Badge label={String(items.length)} />
            </HStack>
            <List hasDividers density="compact">
              {items.map(s => (
                <ListItem
                  key={s.id}
                  label={s.title}
                  description={changeDescription(s)}
                  endContent={
                    <Token
                      size="sm"
                      label={isApplied ? category.applied : category.pending}
                      color="green"
                    />
                  }
                />
              ))}
            </List>
          </VStack>
        );
      })}

      {kept.length > 0 && (
        <VStack gap={2}>
          <HStack gap={2} vAlign="center">
            <Heading level={3}>Kept</Heading>
            <Badge label={String(kept.length)} />
          </HStack>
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

      {undecided.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Not reviewed this time</Heading>
          <List hasDividers density="compact">
            {categories.map(c => {
              const n = undecided.filter(s => s.category === c.key).length;
              return n === 0 ? null : (
                <ListItem
                  key={c.key}
                  label={c.label}
                  description={`${n} undecided suggestion${n === 1 ? '' : 's'} roll over to the next review`}
                />
              );
            })}
          </List>
        </VStack>
      )}

      {(notified.length > 0 || questions.length > 0) && (
        <VStack gap={3}>
          <Heading level={3}>Who hears about it</Heading>
          {questions.length > 0 && (
            <Text>
              {questions.length} reporter{questions.length === 1 ? '' : 's'}{' '}
              get{questions.length === 1 ? 's' : ''} the question I drafted,
              and the issue is labelled "Needs info".
            </Text>
          )}
          {notified.length > 0 && (
            <CheckboxInput
              label={`Notify reporters of closed and merged issues (${reporters.length})`}
              description={reporters.join(', ')}
              value={notifyReporters}
              onChange={onNotifyChange}
              isDisabled={isApplied}
            />
          )}
          {notifyReporters && notified.length > 0 && (
            <Card variant="muted">
              <VStack gap={2}>
                <Text type="supporting" color="secondary">
                  Message preview
                </Text>
                <Text>{messagePreview(notified[0])}</Text>
              </VStack>
            </Card>
          )}
          <Text type="supporting" color="secondary">
            Your team sees a summary of these changes at {TEAM.cycle} planning.
          </Text>
        </VStack>
      )}
    </VStack>
  );
}
