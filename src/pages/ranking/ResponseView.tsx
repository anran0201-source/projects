import {Calculator} from 'lucide-react';
import {Card} from '@astryxdesign/core/Card';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Icon} from '@astryxdesign/core/Icon';
import {List, ListItem} from '@astryxdesign/core/List';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TASK, type ModelResponse} from './data';

/** Multi-line math text: one block per line, paragraphs split on blank lines. */
export function MathText({text}: {text: string}) {
  return (
    <VStack gap={3}>
      {text.split('\n\n').map((para, i) => (
        <VStack key={i} gap={1}>
          {para.split('\n').map((line, j) => (
            <Text key={j} display="block">
              {line}
            </Text>
          ))}
        </VStack>
      ))}
    </VStack>
  );
}

export function TaskPrompt() {
  return (
    <VStack gap={3}>
      <Text display="block">{TASK.prompt.intro}</Text>
      <Text display="block" type="large" weight="semibold">
        {TASK.prompt.equation}
      </Text>
      <Text display="block">{TASK.prompt.outro}</Text>
    </VStack>
  );
}

/**
 * One response, as a teacher reads it. Tool calls are collapsed behind a
 * plain-language line; the code is there for anyone who wants it, but nobody
 * has to read Python to judge the math.
 */
export function ResponseView({response}: {response: ModelResponse}) {
  return (
    <VStack gap={5}>
      {response.toolCalls.map((call, i) => (
        <Card key={i} variant="muted" padding={3}>
          <Collapsible
            defaultIsOpen={false}
            trigger={
              <HStack gap={2} vAlign="center">
                <Icon icon={Calculator} size="sm" />
                <Text weight="medium">{call.summary}</Text>
              </HStack>
            }>
            <VStack gap={2}>
              <CodeBlock code={call.code} language="python" title="What it ran" />
              <Text type="supporting" color="secondary">
                Result: {call.output}
              </Text>
            </VStack>
          </Collapsible>
        </Card>
      ))}

      {response.steps.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Working</Heading>
          <List hasDividers>
            {response.steps.map(step => (
              <ListItem
                key={step.title}
                align="start"
                label={<Text weight="medium">{step.title}</Text>}
                description={<MathText text={step.body} />}
              />
            ))}
          </List>
        </VStack>
      )}

      <VStack gap={2}>
        <Heading level={3}>Final answer</Heading>
        <Card padding={4}>
          <MathText text={response.finalAnswer} />
        </Card>
      </VStack>
    </VStack>
  );
}
