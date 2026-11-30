import { useState, type ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { Pencil } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { InfoHint } from '@/shared/ui/info-hint';
import type { AssetClassView, Overview } from '../../types';
import { ClassTargetsEditForm } from '../../targets/components/class-targets-edit-form';
import { moderateFormValues } from '../../targets/lib/moderate-targets';
import { targetDistanceRows } from '../lib/target-distance';
import { TargetDistanceList } from './target-distance-list';

export const MY_TARGETS_ANCHOR: string = 'my-targets';

export interface MyTargetsCardProps {
    readonly classes: readonly AssetClassView[];
    readonly overview: Overview | undefined;
    readonly currency: string;
    readonly firstTime: boolean;
}

type MyTargetsMode = 'view' | 'viewer' | 'edit' | 'firstTime';

interface HeadingProps {
    readonly mode: MyTargetsMode;
    readonly onEdit: () => void;
}

const DESCRIPTION_KEYS: Readonly<
    Record<
        MyTargetsMode,
        'myTargets.description' | 'myTargets.viewerDescription' | 'myTargets.editDescription' | 'myTargets.firstTimeDescription'
    >
> = {
    view: 'myTargets.description',
    viewer: 'myTargets.viewerDescription',
    edit: 'myTargets.editDescription',
    firstTime: 'myTargets.firstTimeDescription'
};

function MyTargetsHeading({ mode, onEdit }: HeadingProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-semibold">{t('myTargets.title')}</h3>
                    <InfoHint title={t('myTargets.title')} text={t('myTargets.info')} />
                </div>
                <p className="text-sm text-content-muted">{t(DESCRIPTION_KEYS[mode])}</p>
            </div>
            {mode === 'view' ? (
                <Button type="button" variant="secondary" size="sm" onClick={onEdit}>
                    <Pencil className="size-4" aria-hidden="true" />
                    {t('myTargets.edit')}
                </Button>
            ) : null}
        </div>
    );
}

function EmptyPortfolioHint(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <p className="text-sm text-content-muted">
            {t('myTargets.emptyHint')}{' '}
            <Link to="/portfolio/get-started" className="font-semibold text-accent-strong underline-offset-2 hover:underline">
                {t('emptyPortfolio.link')}
            </Link>
        </p>
    );
}

function useMode(firstTime: boolean): { readonly mode: MyTargetsMode; readonly setEditing: (editing: boolean) => void } {
    const { canEdit } = useRole();
    const [editing, setEditing] = useState<boolean>(false);
    if (!canEdit) {
        return { mode: 'viewer', setEditing };
    }
    if (firstTime) {
        return { mode: 'firstTime', setEditing };
    }
    return { mode: editing ? 'edit' : 'view', setEditing };
}

export function MyTargetsCard({ classes, overview, currency, firstTime }: MyTargetsCardProps): ReactElement {
    const { mode, setEditing } = useMode(firstTime);
    const editing: boolean = mode === 'edit' || mode === 'firstTime';
    return (
        <Card id={MY_TARGETS_ANCHOR} className="flex scroll-mt-24 flex-col gap-4">
            <MyTargetsHeading
                mode={mode}
                onEdit={(): void => {
                    setEditing(true);
                }}
            />
            {editing ? (
                <ClassTargetsEditForm
                    classes={classes}
                    overview={overview}
                    prefill={mode === 'firstTime' ? moderateFormValues(classes) : undefined}
                    canCancel={mode === 'edit'}
                    onDone={(): void => {
                        setEditing(false);
                    }}
                />
            ) : (
                <TargetDistanceList rows={targetDistanceRows(classes, overview)} currency={currency} />
            )}
            {!editing && overview?.empty === true ? <EmptyPortfolioHint /> : null}
        </Card>
    );
}
