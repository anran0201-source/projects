// Step 3: the core loop. The PM works through "Likely already done"
// suggestions, checks the evidence, closes in bulk and keeps what's wrong.

import {useState} from 'react';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Button} from '@astryxdesign/core/Button';
import {Token} from '@astryxdesign/core/Token';
import {Icon} from '@astryxdesign/core/Icon';
import {Divider} from '@astryxdesign/core/Divider';
import {Banner} from '@astryxdesign/core/Banner';
import {Badge} from '@astryxdesign/core/Badge';
import {Section} from '@astryxdesign/core/Section';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {TextArea} from '@astryxdesign/core/TextArea';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {
  Clock,
  FileText,
  GitCommitHorizontal,
  GitPullRequest,
  Copy,
  Sparkles,
  X,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';

import {
  KEEP_REASONS,
  type Confidence,
  type DoneSuggestion,
  type EvidenceKind,
} from './data';
import type {Decision, KeepNote} from './index';

const EVIDENCE_ICON: Record<EvidenceKind, LucideIcon> = {
  pr: GitPullRequest,
  release: FileText,
  activity: Clock,
  similar: Copy,
  commit: GitCommitHorizontal,
};

const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: 'High confidence',
  medium: 'Check first',
};

function DecisionToken({decision}: {decision?: Decision}) {
  if (decision === 'close') {
    return <Token size="sm" label="Will close" color="green" />;
  }
  if (decision === 'keep') {
    return <Token size="sm" label="Kept open" color="gray" />;
  }
  return null;
}

export function ReviewList({
  suggestions,
  decisions,
  selectedId,
  onSelect,
  onCloseMany,
}: {
  suggestions: DoneSuggestion[];
  decisions: Record<string, Decision>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCloseMany: (ids: string[]) => void;
}) {
  const [filter, setFilter] = useState('open');
  const [checked, setChecked] = useState<string[]>([]);

  const visible = suggestions.filter(s =>
    filter === 'open' ? !decisions[s.id] : true,
  );
  const groups: {confidence: Confidence; title: string; items: DoneSuggestion[]}[] = [
    {
      confidence: 'high',
      title: 'High confidence: a merged fix is linked',
      items: visible.filter(s => s.confidence === 'high'),
    },
    {
      confidence: 'medium',
      title: 'Check first: the fix may be partial',
      items: visible.filter(s => s.confidence === 'medium'),
    },
  ];
  const openHigh = suggestions.filter(
    s => s.confidence === 'high' && !decisions[s.id],
  );
  const checkedOpen = checked.filter(id => !decisions[id]);

  const toggle = (id: string, isChecked: boolean) =>
    setChecked(prev =>
      isChecked ? [...prev, id] : prev.filter(other => other !== id),
    );

  const closeChecked = () => {
    onCloseMany(checkedOpen);
    setChecked([]);
  };

  return (
    <VStack gap={0}>
      <Section variant="transparent" paddingInline={5} paddingBlockStart={5} paddingBlockEnd={0}>
        <VStack gap={1}>
          <Heading level={2}>Likely already done</Heading>
          <Text color="secondary">
            These issues look fixed by work that already shipped. Closing them
            marks them done and links the fix.
          </Text>
        </VStack>
      </Section>

      <Section variant="transparent" paddingInline={5} paddingBlock={3}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <SegmentedControl
          label="Show"
          value={filter}
          onChange={setFilter}
          size="sm">
          <SegmentedControlItem label="Undecided" value="open" />
          <SegmentedControlItem label="All" value="all" />
        </SegmentedControl>
        <StackItem size="fill" />
        {checkedOpen.length > 0 ? (
          <Button
            label={`Close ${checkedOpen.length} selected`}
            variant="primary"
            size="sm"
            onClick={closeChecked}
          />
        ) : (
          <Button
            label={`Close all high confidence (${openHigh.length})`}
            size="sm"
            icon={<Icon icon={Sparkles} size="sm" />}
            isDisabled={openHigh.length === 0}
            onClick={() => onCloseMany(openHigh.map(s => s.id))}
          />
        )}
      </HStack>
      </Section>
      <Divider />

      {groups.map(group =>
        group.items.length === 0 ? null : (
          <VStack gap={0} key={group.confidence}>
            <Section variant="muted" paddingInline={5} paddingBlock={2}>
              <HStack gap={2} vAlign="center">
                <Heading level={4} accessibilityLevel={3}>
                  {group.title}
                </Heading>
                <Badge label={String(group.items.length)} />
              </HStack>
            </Section>
            <List hasDividers density="compact" edge="padded">
              {group.items.map(s => (
                <ListItem
                  key={s.id}
                  label={s.title}
                  description={`${s.id} · ${s.reason}`}
                  isSelected={s.id === selectedId}
                  onClick={() => onSelect(s.id)}
                  startContent={
                    <CheckboxInput
                      label={`Select ${s.id}`}
                      isLabelHidden
                      size="sm"
                      isDisabled={Boolean(decisions[s.id])}
                      value={checked.includes(s.id) && !decisions[s.id]}
                      onChange={isChecked => toggle(s.id, isChecked)}
                    />
                  }
                  endContent={
                    <HStack gap={2} vAlign="center">
                      {s.learnedNote && !decisions[s.id] && (
                        <Token size="sm" label="Updated by your feedback" color="purple" />
                      )}
                      <DecisionToken decision={decisions[s.id]} />
                    </HStack>
                  }
                />
              ))}
            </List>
          </VStack>
        ),
      )}
      {visible.length === 0 && (
        <Section variant="transparent" padding={5}>
          <VStack gap={1}>
            <Text weight="semibold">
              All suggestions in this category are decided.
            </Text>
            <Text color="secondary">
              Continue to check your changes before applying them.
            </Text>
          </VStack>
        </Section>
      )}
    </VStack>
  );
}

export function ReviewInspector({
  suggestion,
  decision,
  keepNote,
  notifyReporters,
  onNotifyChange,
  onClose,
  onKeep,
  onUndo,
  onDismiss,
}: {
  suggestion: DoneSuggestion;
  decision?: Decision;
  keepNote?: KeepNote;
  notifyReporters: boolean;
  onNotifyChange: (value: boolean) => void;
  onClose: () => void;
  onKeep: () => void;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  return (
    <VStack gap={4}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <Text type="supporting" color="secondary">
            {suggestion.id}
          </Text>
          <Token
            size="sm"
            label={CONFIDENCE_LABEL[suggestion.confidence]}
            color={suggestion.confidence === 'high' ? 'green' : 'yellow'}
          />
          <StackItem size="fill" />
          <Button
            label="Close details"
            variant="ghost"
            size="sm"
            isIconOnly
            icon={<Icon icon={X} size="sm" />}
            onClick={onDismiss}
          />
        </HStack>
        <Heading level={3}>{suggestion.title}</Heading>
      </VStack>

      {suggestion.learnedNote && !decision && (
        <Banner
          status="info"
          title="Confidence lowered from your feedback"
          description={suggestion.learnedNote}
          collapsible={false}
        />
      )}

      {decision === 'close' && (
        <Banner
          status="success"
          title="Will close as done when you apply"
          description={
            notifyReporters
              ? `${suggestion.reporter} will be told it was fixed by the linked work.`
              : 'The reporter will not be notified.'
          }
          collapsible={false}
          endContent={<Button label="Undo" size="sm" onClick={onUndo} />}
        />
      )}
      {decision === 'keep' && keepNote && (
        <Banner
          status="info"
          title={`Kept open: ${keepNote.reason}`}
          description={
            keepNote.note ||
            'The AI will use this to judge similar suggestions.'
          }
          collapsible={false}
          endContent={<Button label="Undo" size="sm" onClick={onUndo} />}
        />
      )}

      {!decision && (
        <VStack gap={3}>
          <HStack gap={2}>
            <Button label="Close as done" variant="primary" onClick={onClose} />
            <Button label="Keep open" onClick={onKeep} />
          </HStack>
          <CheckboxInput
            label={`Notify ${suggestion.reporter}`}
            description="Tells the reporter which fix closed it"
            value={notifyReporters}
            onChange={onNotifyChange}
            size="sm"
          />
        </VStack>
      )}

      <Divider />

      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <Icon icon={Sparkles} size="sm" color="accent" />
          <Heading level={4}>Why I think it's done</Heading>
        </HStack>
        <Text>{suggestion.reason}.</Text>
        <List density="compact">
          {suggestion.evidence.map(e => (
            <ListItem
              key={e.label}
              align="start"
              startContent={<Icon icon={EVIDENCE_ICON[e.kind]} size="sm" />}
              label={e.label}
              description={
                <Text type="supporting" color="secondary">
                  {e.detail}
                </Text>
              }
            />
          ))}
        </List>
      </VStack>

      <Divider />

      <MetadataList columns="single" label={{position: 'start', width: 104}}>
        <MetadataListItem label="Reporter">
          <Text>{suggestion.reporter}</Text>
        </MetadataListItem>
        <MetadataListItem label="Created">
          <Text>{suggestion.created}</Text>
        </MetadataListItem>
        <MetadataListItem label="Last activity">
          <Text>{suggestion.lastActivity}</Text>
        </MetadataListItem>
        <MetadataListItem label="Project">
          <Text>{suggestion.project}</Text>
        </MetadataListItem>
      </MetadataList>
    </VStack>
  );
}

export function KeepOpenDialog({
  suggestion,
  onCancel,
  onConfirm,
}: {
  suggestion: DoneSuggestion;
  onCancel: () => void;
  onConfirm: (id: string, note: KeepNote, learning: string) => void;
}) {
  const [reason, setReason] = useState(KEEP_REASONS[0].value);
  const [note, setNote] = useState('');
  const chosen = KEEP_REASONS.find(r => r.value === reason) ?? KEEP_REASONS[0];

  return (
    <Dialog
      isOpen
      onOpenChange={isOpen => !isOpen && onCancel()}
      width={480}
      purpose="form">
      <DialogHeader
        title={`Keep ${suggestion.id} open?`}
        subtitle="Tell me why, so my next suggestions get better."
        onOpenChange={isOpen => !isOpen && onCancel()}
      />
      <Section variant="transparent" padding={5}>
      <VStack gap={4}>
        <RadioList
          label="Reason"
          isLabelHidden
          value={reason}
          onChange={setReason}>
          {KEEP_REASONS.map(r => (
            <RadioListItem
              key={r.value}
              value={r.value}
              label={r.label}
              description={r.description}
            />
          ))}
        </RadioList>
        <TextArea
          label="Note for the team"
          isOptional={reason !== 'other'}
          isRequired={reason === 'other'}
          placeholder="e.g. Still opens a new tab on iPad"
          value={note}
          onChange={setNote}
          rows={2}
        />
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Keep open"
            variant="primary"
            isDisabled={reason === 'other' && note.trim() === ''}
            onClick={() =>
              onConfirm(
                suggestion.id,
                {reason: chosen.label, note: note.trim()},
                chosen.learning,
              )
            }
          />
        </HStack>
      </VStack>
      </Section>
    </Dialog>
  );
}
