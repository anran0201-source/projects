// Step 1: the PM sees the state of the backlog and where to start.

import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Banner} from '@astryxdesign/core/Banner';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {Icon} from '@astryxdesign/core/Icon';
import {Button} from '@astryxdesign/core/Button';
import {Token} from '@astryxdesign/core/Token';
import {useToast} from '@astryxdesign/core/Toast';
import {
  Archive,
  CircleCheck,
  Copy,
  HelpCircle,
  Target,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';

import {TEAM, type Category, type CategoryKey} from './data';

const CATEGORY_ICON: Record<CategoryKey, LucideIcon> = {
  done: CircleCheck,
  obsolete: Archive,
  duplicates: Copy,
  clarify: HelpCircle,
  unlinked: Target,
};

function StatTile({label, value, note}: {label: string; value: string; note: string}) {
  return (
    <Card>
      <VStack gap={1}>
        <Text color="secondary">{label}</Text>
        <Heading level={2}>{value}</Heading>
        <Text type="supporting" color="secondary">
          {note}
        </Text>
      </VStack>
    </Card>
  );
}

export function OverviewStep({
  categories,
  onReview,
  isIntroDismissed,
  onDismissIntro,
}: {
  categories: Category[];
  onReview: () => void;
  isIntroDismissed: boolean;
  onDismissIntro: () => void;
}) {
  const showToast = useToast();
  const total = categories.reduce((n, c) => n + c.count, 0);
  const high = categories.reduce((n, c) => n + c.highConfidence, 0);

  return (
    <VStack gap={6}>
      {!isIntroDismissed && (
        <Banner
          status="info"
          title={`I reviewed all ${TEAM.backlogSize} open issues in ${TEAM.name}. ${total} could change before planning.`}
          description={
            'Start with "Likely already done": most of these are backed by merged PRs, so they are quick to confirm. Nothing changes until you apply.'
          }
          collapsible={false}
          isDismissable
          dismissLabel="Dismiss summary"
          onDismiss={onDismissIntro}
        />
      )}

      <Grid columns={{minWidth: 180, max: 4}} gap={4}>
        <StatTile
          label="Open issues"
          value={String(TEAM.backlogSize)}
          note="+46 since last review"
        />
        <StatTile
          label="Suggestions"
          value={String(total)}
          note={`${high} with high confidence`}
        />
        <StatTile
          label="Untouched 6+ months"
          value="311"
          note="38% of the backlog"
        />
        <StatTile label="Estimated review" value="~20 min" note="Most is bulk confirm" />
      </Grid>

      <VStack gap={2}>
        <Heading level={2}>Suggestions by category</Heading>
        <List hasDividers>
          {categories.map(category => {
            const isBuilt = category.key === 'done';
            return (
              <ListItem
                key={category.key}
                label={category.label}
                description={category.description}
                startContent={
                  <Icon icon={CATEGORY_ICON[category.key]} size="md" />
                }
                endContent={
                  <HStack gap={4} vAlign="center">
                    <VStack gap={0} hAlign="end">
                      <Text weight="semibold" hasTabularNumbers>
                        {category.count}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {category.highConfidence} high confidence
                      </Text>
                    </VStack>
                    {isBuilt ? (
                      <Button
                        label="Review"
                        variant="primary"
                        size="sm"
                        onClick={onReview}
                      />
                    ) : (
                      <Token size="sm" label="Not in prototype" color="gray" />
                    )}
                  </HStack>
                }
                onClick={
                  isBuilt
                    ? onReview
                    : () =>
                        showToast({
                          body: `In the full product, "${category.label}" opens the same review view`,
                          uniqueID: `preview-${category.key}`,
                        })
                }
              />
            );
          })}
        </List>
      </VStack>
    </VStack>
  );
}
