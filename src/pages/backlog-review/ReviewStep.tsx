// Step 3: the core loop. The PM works through one collapsible section per
// category, checks the evidence, accepts in bulk and keeps what's wrong.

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
import {Card} from '@astryxdesign/core/Card';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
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
  HelpCircle,
  PackageX,
  Sparkles,
  Target,
  UserX,
  X,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';

import {
  KEEP_REASONS,
  actionLabel,
  type Category,
  type CategoryKey,
  type Confidence,
  type EvidenceKind,
  type Suggestion,
} from './data';
import type {Decision, KeepNote} from './index';

const EVIDENCE_ICON: Record<EvidenceKind, LucideIcon> = {
  pr: GitPullRequest,
  release: FileText,
  activity: Clock,
  similar: Copy,
  commit: GitCommitHorizontal,
  removed: PackageX,
  person: UserX,
  missing: HelpCircle,
  priority: Target,
};

const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: 'High confidence',
  medium: 'Check first',
};

function DecisionToken({
  category,
  decision,
}: {
  category: Category;
  decision?: Decision;
}) {
  if (decision === 'accept') {
    return <Token size="sm" label={category.pending} color="green" />;
  }
  if (decision === 'keep') {
    return <Token size="sm" label="Kept" color="gray" />;
  }
  return null;
}

function rowDescription(s: Suggestion) {
  return s.duplicateOf
    ? `${s.id} · Duplicate of ${s.duplicateOf.id}: ${s.duplicateOf.title}`
    : `${s.id} · ${s.reason}`;
}

export function ReviewList({
  suggestions,
  categories,
  decisions,
  selectedId,
  openSections,
  onOpenSectionsChange,
  onSelect,
  onAcceptMany,
}: {
  suggestions: Suggestion[];
  categories: Category[];
  decisions: Record<string, Decision>;
  selectedId: string | null;
  openSections: CategoryKey[];
  onOpenSectionsChange: (keys: CategoryKey[]) => void;
  onSelect: (id: string) => void;
  onAcceptMany: (category: Category, ids: string[]) => void;
}) {
  const [filter, setFilter] = useState('open');
  const [checked, setChecked] = useState<string[]>([]);

  const toggle = (id: string, isChecked: boolean) =>
    setChecked(prev =>
      isChecked ? [...prev, id] : prev.filter(other => other !== id),
    );

  return (
    <VStack gap={0}>
      <Section variant="transparent" paddingInline={5} paddingBlockStart={5} paddingBlockEnd={0}>
        <HStack gap={3} vAlign="end" wrap="wrap">
          <StackItem size="fill">
            <VStack gap={1}>
              <Heading level={2}>Review suggestions</Heading>
              <Text color="secondary">
                Open a category, check my reasons, then accept or keep each
                suggestion. Nothing changes until you apply.
              </Text>
            </VStack>
          </StackItem>
          <SegmentedControl
            label="Show"
            value={filter}
            onChange={setFilter}
            size="sm">
            <SegmentedControlItem label="Undecided" value="open" />
            <SegmentedControlItem label="All" value="all" />
          </SegmentedControl>
        </HStack>
      </Section>

      <Section variant="transparent" paddingInline={5} paddingBlock={4}>
        <CollapsibleGroup
          type="multiple"
          chevronPosition="start"
          value={openSections}
          onChange={value =>
            onOpenSectionsChange(
              (Array.isArray(value) ? value : [value]) as CategoryKey[],
            )
          }>
          <VStack gap={4}>
          {categories.map((category, i) => (
            <VStack gap={4} key={category.key}>
            {i > 0 && <Divider />}
            <CategorySection
              category={category}
              isOpen={openSections.includes(category.key)}
              items={suggestions.filter(s => s.category === category.key)}
              isUndecidedOnly={filter === 'open'}
              decisions={decisions}
              selectedId={selectedId}
              checked={checked}
              onToggle={toggle}
              onSelect={onSelect}
              onAcceptMany={ids => {
                onAcceptMany(category, ids);
                setChecked(prev => prev.filter(id => !ids.includes(id)));
              }}
            />
            </VStack>
          ))}
          </VStack>
        </CollapsibleGroup>
      </Section>
    </VStack>
  );
}

function CategorySection({
  category,
  isOpen,
  items,
  isUndecidedOnly,
  decisions,
  selectedId,
  checked,
  onToggle,
  onSelect,
  onAcceptMany,
}: {
  category: Category;
  isOpen: boolean;
  items: Suggestion[];
  isUndecidedOnly: boolean;
  decisions: Record<string, Decision>;
  selectedId: string | null;
  checked: string[];
  onToggle: (id: string, isChecked: boolean) => void;
  onSelect: (id: string) => void;
  onAcceptMany: (ids: string[]) => void;
}) {
  const visible = items.filter(s => !isUndecidedOnly || !decisions[s.id]);
  const decided = items.filter(s => decisions[s.id]).length;
  const openHigh = items.filter(s => s.confidence === 'high' && !decisions[s.id]);
  const checkedOpen = items
    .filter(s => checked.includes(s.id) && !decisions[s.id])
    .map(s => s.id);
  const groups = (['high', 'medium'] as Confidence[]).map(confidence => ({
    confidence,
    title: category.groups[confidence],
    items: visible.filter(s => s.confidence === confidence),
  }));

  // The header row holds the toggle (title, count, subtitle) and, while the
  // section is open, its bulk action. The rows render below the header, so
  // every line of text starts on the same left edge.
  return (
    <VStack gap={4}>
      <HStack gap={4} vAlign="center">
        <StackItem size="fill">
          <Collapsible
            value={category.key}
            trigger={
              <VStack gap={1}>
                <HStack gap={2} vAlign="center">
                  <Heading level={3}>{category.label}</Heading>
                  <Badge label={String(items.length)} />
                  {decided > 0 && (
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {decided === items.length
                        ? 'All decided'
                        : `${decided} of ${items.length} decided`}
                    </Text>
                  )}
                </HStack>
                <Text color="secondary">{category.description}</Text>
              </VStack>
            }
          />
        </StackItem>
        {isOpen &&
          (checkedOpen.length > 0 ? (
            <Button
              label={category.bulkSelected(checkedOpen.length)}
              variant="primary"
              size="sm"
              onClick={() => onAcceptMany(checkedOpen)}
            />
          ) : (
            <Button
              label={category.bulkAll(openHigh.length)}
              size="sm"
              icon={<Icon icon={Sparkles} size="sm" />}
              isDisabled={openHigh.length === 0}
              onClick={() => onAcceptMany(openHigh.map(s => s.id))}
            />
          ))}
      </HStack>

      {isOpen &&
        (visible.length === 0 ? (
          <Text color="secondary">
            Every suggestion here is decided. Switch to All to see them.
          </Text>
        ) : (
          // Gaps of 4 match the bleed of the muted group bars, so they never
          // overlap the row above.
          <VStack gap={4}>
            {groups.map(group =>
              group.items.length === 0 ? null : (
                <VStack gap={0} key={group.confidence}>
                  <Section variant="muted" paddingInline={5} paddingBlock={2}>
                    <HStack gap={2} vAlign="center">
                      <Heading level={4} accessibilityLevel={4}>
                        {group.title}
                      </Heading>
                      <Badge label={String(group.items.length)} />
                    </HStack>
                  </Section>
                  <List hasDividers density="compact" edge="outset">
                    {group.items.map(s => (
                      <ListItem
                        key={s.id}
                        label={s.title}
                        description={rowDescription(s)}
                        isSelected={s.id === selectedId}
                        onClick={() => onSelect(s.id)}
                        startContent={
                          <CheckboxInput
                            label={`Select ${s.id}`}
                            isLabelHidden
                            size="sm"
                            isDisabled={Boolean(decisions[s.id])}
                            value={checked.includes(s.id) && !decisions[s.id]}
                            onChange={isChecked => onToggle(s.id, isChecked)}
                          />
                        }
                        endContent={
                          <HStack gap={2} vAlign="center">
                            {s.learnedNote && !decisions[s.id] && (
                              <Token size="sm" label="Updated by your feedback" color="purple" />
                            )}
                            <DecisionToken category={category} decision={decisions[s.id]} />
                          </HStack>
                        }
                      />
                    ))}
                  </List>
                </VStack>
              ),
            )}
          </VStack>
        ))}
    </VStack>
  );
}

function acceptedBanner(category: Category, s: Suggestion, notify: boolean) {
  const notifyText = notify
    ? `${s.reporter} will be told why.`
    : 'The reporter will not be notified.';
  switch (category.key) {
    case 'done':
      return {title: 'Will close as done when you apply', description: notify ? `${s.reporter} will be told it was fixed by the linked work.` : notifyText};
    case 'obsolete':
      return {title: 'Will close as obsolete when you apply', description: notifyText};
    case 'duplicates':
      return {title: `Will merge into ${s.duplicateOf?.id} when you apply`, description: `Comments and customer requests move to the main issue. ${notifyText}`};
    case 'clarify':
      return {title: 'Will send the question when you apply', description: `${s.reporter} gets the question and the issue is labelled "Needs info".`};
    default:
      return {title: 'Will move to the icebox when you apply', description: 'It stays searchable and comes back if you link it to a priority.'};
  }
}

const NOTIFY_HINT: Partial<Record<CategoryKey, string>> = {
  done: 'Tells the reporter which fix closed it',
  obsolete: 'Tells the reporter why it was closed',
  duplicates: 'Tells the reporter where to follow it',
};

export function ReviewInspector({
  suggestion,
  category,
  decision,
  keepNote,
  notifyReporters,
  onNotifyChange,
  onAccept,
  onKeep,
  onUndo,
  onDismiss,
}: {
  suggestion: Suggestion;
  category: Category;
  decision?: Decision;
  keepNote?: KeepNote;
  notifyReporters: boolean;
  onNotifyChange: (value: boolean) => void;
  onAccept: () => void;
  onKeep: () => void;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  const accepted = acceptedBanner(category, suggestion, notifyReporters);
  const notifyHint = NOTIFY_HINT[category.key];

  return (
    <VStack gap={4}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <Text type="supporting" color="secondary">
            {suggestion.id} · {category.label}
          </Text>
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
        <HStack>
          <Token
            size="sm"
            label={CONFIDENCE_LABEL[suggestion.confidence]}
            color={suggestion.confidence === 'high' ? 'green' : 'yellow'}
          />
        </HStack>
      </VStack>

      {suggestion.learnedNote && !decision && (
        <Banner
          status="info"
          title="Confidence lowered from your feedback"
          description={suggestion.learnedNote}
          collapsible={false}
        />
      )}

      {decision === 'accept' && (
        <Banner
          status="success"
          title={accepted.title}
          description={accepted.description}
          collapsible={false}
          endContent={<Button label="Undo" size="sm" onClick={onUndo} />}
        />
      )}
      {decision === 'keep' && keepNote && (
        <Banner
          status="info"
          title={`Kept: ${keepNote.reason}`}
          description={
            keepNote.note ||
            'The AI will use this to judge similar suggestions.'
          }
          collapsible={false}
          endContent={<Button label="Undo" size="sm" onClick={onUndo} />}
        />
      )}

      {suggestion.question && (
        <Card variant="muted">
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <Icon icon={Sparkles} size="sm" color="accent" />
              <Text type="supporting" color="secondary">
                Question I drafted for {suggestion.reporter}
              </Text>
            </HStack>
            <Text>{suggestion.question}</Text>
          </VStack>
        </Card>
      )}

      {!decision && (
        <VStack gap={3}>
          <HStack gap={2} wrap="wrap">
            <Button
              label={actionLabel(category, suggestion)}
              variant="primary"
              onClick={onAccept}
            />
            <Button label={category.keepLabel} onClick={onKeep} />
          </HStack>
          {notifyHint && (
            <CheckboxInput
              label={`Notify ${suggestion.reporter}`}
              description={notifyHint}
              value={notifyReporters}
              onChange={onNotifyChange}
              size="sm"
            />
          )}
        </VStack>
      )}

      <Divider />

      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <Icon icon={Sparkles} size="sm" color="accent" />
          <Heading level={4}>{category.why}</Heading>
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
        {suggestion.duplicateOf && (
          <MetadataListItem label="Main issue">
            <Text>
              {suggestion.duplicateOf.id} · {suggestion.duplicateOf.title}
            </Text>
          </MetadataListItem>
        )}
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
  category,
  onCancel,
  onConfirm,
}: {
  suggestion: Suggestion;
  category: Category;
  onCancel: () => void;
  onConfirm: (id: string, note: KeepNote, learning: string) => void;
}) {
  const reasons = KEEP_REASONS[category.key];
  const [reason, setReason] = useState(reasons[0].value);
  const [note, setNote] = useState('');
  const chosen = reasons.find(r => r.value === reason) ?? reasons[0];

  return (
    <Dialog
      isOpen
      onOpenChange={isOpen => !isOpen && onCancel()}
      width={480}
      purpose="form">
      <DialogHeader
        title={`${category.keepLabel}: ${suggestion.id}?`}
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
          {reasons.map(r => (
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
            label={category.keepLabel}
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
