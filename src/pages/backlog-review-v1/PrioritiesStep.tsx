// Step 2: the PM confirms or corrects the AI's read of current priorities.
// Every relevance judgement in the review depends on this.

import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {Selector} from '@astryxdesign/core/Selector';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Token} from '@astryxdesign/core/Token';
import {useToast} from '@astryxdesign/core/Toast';

import {PRIORITIES, PRIORITY_LEVEL_OPTIONS, type PriorityLevel} from './data';

const LEVEL_TOKEN: Record<PriorityLevel, 'green' | 'blue' | 'gray'> = {
  focus: 'green',
  maintain: 'blue',
  paused: 'gray',
};

export function PrioritiesStep({
  levels,
  onChange,
}: {
  levels: Record<string, PriorityLevel>;
  onChange: (id: string, level: PriorityLevel) => void;
}) {
  const showToast = useToast();
  const staleOnes = PRIORITIES.filter(
    p => p.staleHint && levels[p.id] === p.level,
  );

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>Is this still what the team is working towards?</Heading>
        <Text color="secondary">
          I read these from your initiatives, projects and roadmap. I use them
          to judge which issues are still relevant, so correct anything that's
          out of date.
        </Text>
      </VStack>

      {staleOnes.map(p => (
        <Banner
          key={p.id}
          status="warning"
          title={`${p.name} may be out of date`}
          description={p.staleHint}
          endContent={
            <HStack gap={2}>
              <Button
                label="Mark as paused"
                size="sm"
                onClick={() => onChange(p.id, 'paused')}
              />
            </HStack>
          }
        />
      ))}

      <List hasDividers>
        {PRIORITIES.map(p => (
          <ListItem
            key={p.id}
            label={p.name}
            description={`${p.source} · ${p.issueCount} backlog issues · AI read: ${p.aiNote}`}
            endContent={
              <HStack gap={3} vAlign="center">
                {levels[p.id] !== p.level && (
                  <Token size="sm" label="Changed by you" color="purple" />
                )}
                <Selector
                  label={`Priority for ${p.name}`}
                  isLabelHidden
                  size="sm"
                  width={140}
                  options={PRIORITY_LEVEL_OPTIONS}
                  value={levels[p.id]}
                  onChange={value => value && onChange(p.id, value as PriorityLevel)}
                  renderValue={option => (
                    <Token
                      size="sm"
                      label={String(option.label)}
                      color={LEVEL_TOKEN[option.value as PriorityLevel]}
                    />
                  )}
                />
              </HStack>
            }
          />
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
    </VStack>
  );
}
