import {Card} from '@astryxdesign/core/Card';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Divider} from '@astryxdesign/core/Divider';
import {InfoTip} from '@astryxdesign/core/InfoTip';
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
 * One response, as a teacher reads it. Tool calls show the original code and
 * output under a plain title, with a help tip that explains them in
 * non-technical terms.
 */
export function ResponseView({response}: {response: ModelResponse}) {
  return (
    <VStack gap={5}>
      {response.toolCalls.map((call, i) => (
        <VStack key={i} gap={2}>
          <HStack gap={1} vAlign="center">
            <Heading level={3}>Tool call: Python</Heading>
            <InfoTip
              label="What is a tool call?"
              content="The model ran a short computer program to help with the math. Below is the code it ran and the result it got back. You don't need to read the code: judge the math in its final answer."
            />
          </HStack>
          <Card padding={0}>
            <CodeBlock
              code={call.code}
              language="python"
              hasLanguageLabel={false}
              hasCopyButton={false}
              container="section"
              width="100%"
            />
            <Divider />
            <CodeBlock
              code={`Output: ${call.output}`}
              hasCopyButton={false}
              container="section"
              width="100%"
            />
          </Card>
        </VStack>
      ))}

      {response.steps.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Working</Heading>
          <Card padding={2}>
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
          </Card>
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
