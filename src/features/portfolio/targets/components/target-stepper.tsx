import type { ReactElement } from 'react';
import { useController, type Control, type UseControllerReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { FULL_TARGET_BPS, type ClassTargetsFormValues } from '../schemas/class-targets.schema';
import { PercentStepper } from './percent-stepper';

export interface TargetStepperProps {
    readonly index: number;
    readonly control: Control<ClassTargetsFormValues>;
    readonly name: string;
}

const STEP_BPS: number = 100;

export function TargetStepper({ index, control, name }: TargetStepperProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    const path: `targets.${number}.targetBps` = `targets.${String(index) as `${number}`}.targetBps`;
    const controller: UseControllerReturn<ClassTargetsFormValues> = useController({ control, name: path });
    return (
        <PercentStepper
            value={controller.field.value as number}
            onChange={controller.field.onChange}
            stepBps={STEP_BPS}
            minBps={0}
            maxBps={FULL_TARGET_BPS}
            inputLabel={t('targets.targetLabel', { name })}
            decreaseLabel={t('targets.decrease', { name })}
            increaseLabel={t('targets.increase', { name })}
            error={controller.fieldState.error?.message}
        />
    );
}
