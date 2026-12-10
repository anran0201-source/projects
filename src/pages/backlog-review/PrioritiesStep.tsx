// Step 2: the PM confirms the AI's read of current priorities, removing any
// that are out of date. Every relevance judgement in the review depends on it.

import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {useContainerReveal} from '@astryxdesign/core/hooks';

import {PRIORITIES, type Priority} from './data';

// Remove shows only when the row is hovered or focused, so the list reads
// calmly. Keyboard and touch users still see it (the hook handles both).
function PriorityRow({
  priority,
  onRemove,
}: {
  priority: Priority;
  onRemove: (id: string) => void;
}) {
  const {getContainerProps, getContentRevealProps} = useContainerReveal();
  return (
    <ListItem
      {...getContainerProps({hoverDelay: 100})}
      label={priority.name}
      description={`${priority.source} · ${priority.issueCount} backlog issues · ${priority.aiNote}`}
      endContent={
        <Text {...getContentRevealProps()}>
          <Button
            label={`Remove ${priority.name}`}
            variant="ghost"
            size="sm"
            onClick={() => onRemove(priority.id)}>
            Remove
          </Button>
        </Text>
      }
    />
  );
}

export function PrioritiesStep({
  removedIds,
  onRemove,
  onRestore,
}: {
  removedIds: string[];
  onRemove: (id: string) => void;
  onRestore: (id: string) => void;
}) {
  const showToast = useToast();
  const current = PRIORITIES.filter(p => !removedIds.includes(p.id));
  const removed = PRIORITIES.filter(p => removedIds.includes(p.id));
  const staleOnes = current.filter(p => p.staleHint);

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>Is this still what the team is working towards?</Heading>
        <Text color="secondary">
          I read these from your initiatives, projects and roadmap. I use them
          to judge which issues are still relevant, so remove anything that's
          no longer a priority.
        </Text>
      </VStack>

      {staleOnes.map(p => (
        <Banner
          key={p.id}
          status="warning"
          title={`${p.name} may be out of date`}
          description={p.staleHint}
          collapsible={false}
          endContent={
            <Button
              label="Remove from priorities"
              size="sm"
              onClick={() => onRemove(p.id)}
            />
          }
        />
      ))}

      <List hasDividers>
        {current.map(p => (
          <PriorityRow key={p.id} priority={p} onRemove={onRemove} />
        ))}
      </List>

      <HStack>
        <StackItem>
          <Button
            label="Add a priority"
            variant="ghost"
            onClick={() =>
              showToast({
                body: 'In the full product you can add a priority the AI missed, like a customer commitment',
                uniqueID: 'add-priority',
              })
            }
          />
        </StackItem>
      </HStack>

      {removed.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Removed</Heading>
          <Text color="secondary">
            Issues in these no longer count as linked to a priority. They show
            up under "Not linked to current priorities".
          </Text>
          <List hasDividers>
            {removed.map(p => (
              <ListItem
                key={p.id}
                label={p.name}
                description={`${p.source} · ${p.issueCount} backlog issues`}
                endContent={
                  <Button
                    label="Restore"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRestore(p.id)}
                  />
                }
              />
            ))}
          </List>
        </VStack>
      )}
    </VStack>
  );
}
