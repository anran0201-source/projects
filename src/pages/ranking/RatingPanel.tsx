import {useId} from 'react';
import {Field} from '@astryxdesign/core/Field';
import {FormLayout} from '@astryxdesign/core/FormLayout';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {VStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {CLARITY_SCALE, REASONING_SCALE} from './data';
import type {Rating} from './logic';

type Props = {
  rating: Rating;
  onChange: (rating: Rating) => void;
  /** Show "required" errors on empty fields (after a blocked Next). */
  showErrors: boolean;
};

function ScaleField({
  label,
  scale,
  value,
  onChange,
  showError,
}: {
  label: string;
  scale: Record<number, string>;
  value: number | null;
  onChange: (v: number) => void;
  showError: boolean;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      inputID={id}
      isGroupLabel
      status={
        showError && value === null
          ? {type: 'error', message: `Choose a ${label.toLowerCase()} score.`}
          : undefined
      }>
      <VStack gap={2}>
        <SegmentedControl
          label={label}
          layout="fill"
          value={value === null ? '' : String(value)}
          onChange={v => onChange(Number(v))}>
          {[1, 2, 3, 4, 5].map(n => (
            <SegmentedControlItem key={n} value={String(n)} label={String(n)} />
          ))}
        </SegmentedControl>
        {/* The anchor for the chosen point, or both ends before choosing. */}
        <Text type="supporting" color="secondary">
          {value === null
            ? `1 = ${scale[1].split(' —')[0]} · 5 = ${scale[5]}`
            : `${value} — ${scale[value]}`}
        </Text>
      </VStack>
    </Field>
  );
}

export function RatingPanel({rating, onChange, showErrors}: Props) {
  const correctID = useId();
  const set = (patch: Partial<Rating>) => onChange({...rating, ...patch});

  return (
    // Required is the default, so only the one optional field is marked.
    <FormLayout defaultOptionality="required">
      <Field
        label="Is the final answer correct?"
        inputID={correctID}
        isGroupLabel
        status={
          showErrors && rating.isCorrect === null
            ? {type: 'error', message: 'Choose yes or no.'}
            : undefined
        }>
        <SegmentedControl
          label="Is the final answer correct?"
          layout="fill"
          value={
            rating.isCorrect === null ? '' : rating.isCorrect ? 'yes' : 'no'
          }
          onChange={v => set({isCorrect: v === 'yes'})}>
          <SegmentedControlItem value="yes" label="Yes" />
          <SegmentedControlItem value="no" label="No" />
        </SegmentedControl>
      </Field>
      <ScaleField
        label="Reasoning quality"
        scale={REASONING_SCALE}
        value={rating.reasoning}
        onChange={v => set({reasoning: v})}
        showError={showErrors}
      />
      <ScaleField
        label="Pedagogical clarity"
        scale={CLARITY_SCALE}
        value={rating.clarity}
        onChange={v => set({clarity: v})}
        showError={showErrors}
      />
      <TextArea
        label="Notes"
        isOptional
        description="Anything you noticed. These carry over to your ranking explanation."
        placeholder="e.g. Sign error in step 7"
        value={rating.notes}
        onChange={notes => set({notes})}
        rows={3}
      />
    </FormLayout>
  );
}
