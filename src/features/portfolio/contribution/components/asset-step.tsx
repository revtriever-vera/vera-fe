import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { CatalogGroup } from '../../assets/types';
import type { ClassColorKey, HoldingView } from '../../types';
import { heldOptions, type AssetOption } from '../lib/asset-options';
import type { ContributionRow } from '../lib/contribution-rows';
import type { ContributionPick } from '../lib/use-contribution-flow';
import { AboveTargetNote } from './above-target-note';
import { SearchableAssets } from './searchable-assets';

export interface AssetStepProps {
    readonly classId: string;
    readonly className: string;
    readonly colorKey: ClassColorKey;
    readonly row: ContributionRow | undefined;
    readonly group: CatalogGroup | null;
    readonly holdings: readonly HoldingView[];
    readonly query: string;
    readonly currency: string;
    readonly onQuery: (query: string) => void;
    readonly onPick: (pick: ContributionPick) => void;
}

function acceptAll(): boolean {
    return true;
}

export function AssetStep({
    classId,
    className,
    colorKey,
    row,
    group,
    holdings,
    query,
    currency,
    onQuery,
    onPick
}: AssetStepProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <div className="flex flex-col gap-3">
            <AboveTargetNote row={row} />
            <SearchableAssets
                group={group}
                searchLabel={t('where.searchLabel', { name: className })}
                listLabel={t('where.resultsLabel')}
                held={heldOptions(holdings, classId)}
                holdings={holdings}
                accept={acceptAll}
                query={query}
                colorKey={colorKey}
                currency={currency}
                onQuery={onQuery}
                onPick={(option: AssetOption): void => {
                    onPick(option.pick);
                }}
            />
        </div>
    );
}
