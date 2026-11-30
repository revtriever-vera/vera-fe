import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import type { AssetClassView, ClassColorKey, HoldingView } from '../../types';
import type { CatalogAsset, CatalogGroup, FixedIncomeIndexer } from '../../assets/types';
import { heldOptions, type AssetOption } from '../lib/asset-options';
import { classKeys } from '../lib/class-picker';
import type { ContributionRow } from '../lib/contribution-rows';
import type { ContributionPick, TitleTab } from '../lib/use-contribution-flow';
import type { ContributionAnnouncer } from '../lib/use-contribution-toast';
import { AboveTargetNote } from './above-target-note';
import { AssetListbox } from './asset-listbox';
import { BankTitleForm } from './bank-title-form';
import { SearchableAssets } from './searchable-assets';

const TREASURY_GROUP: CatalogGroup = 'tesouro';

const HELD_GROUP: string = 'held';

export interface TitleStepInput {
    readonly bankFormId: string;
    readonly classes: readonly AssetClassView[];
    readonly assetClass: AssetClassView;
    readonly colorKey: ClassColorKey;
    readonly row: ContributionRow | undefined;
    readonly indexer: FixedIncomeIndexer;
    readonly holdings: readonly HoldingView[];
    readonly tab: TitleTab;
    readonly query: string;
    readonly totalMinor: number | null;
    readonly baseCurrency: string;
    readonly holder: string;
    readonly announce: ContributionAnnouncer;
    readonly onTab: (tab: TitleTab) => void;
    readonly onQuery: (query: string) => void;
    readonly onPick: (pick: ContributionPick) => void;
    readonly onBusy: (busy: boolean) => void;
    readonly onDone: () => void;
}

function pickOf(onPick: (pick: ContributionPick) => void): (option: AssetOption) => void {
    return (option: AssetOption): void => {
        onPick(option.pick);
    };
}

function HeldTitles({ held, props }: { readonly held: readonly AssetOption[]; readonly props: TitleStepInput }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const headingId: string = useId();
    if (held.length === 0) {
        return null;
    }
    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-2">
            <h3 id={headingId} className="text-sm font-semibold text-content">
                {t('where.reinforce')}
            </h3>
            <AssetListbox
                label={t('where.reinforce')}
                groups={[{ id: HELD_GROUP, label: null, options: held }]}
                colorKey={props.colorKey}
                currency={props.baseCurrency}
                showHeldTag={false}
                onPick={pickOf(props.onPick)}
            />
        </section>
    );
}

function TreasuryList({ props, held }: { readonly props: TitleStepInput; readonly held: readonly AssetOption[] }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const keys: ReadonlySet<string> = classKeys(props.assetClass);
    const accept = (asset: CatalogAsset): boolean =>
        asset.suggestedClassKey === null || keys.size === 0 || keys.has(asset.suggestedClassKey);
    return (
        <SearchableAssets
            group={TREASURY_GROUP}
            searchLabel={t('where.treasurySearch')}
            listLabel={t('where.treasuryLabel')}
            held={held}
            holdings={props.holdings}
            accept={accept}
            query={props.query}
            colorKey={props.colorKey}
            currency={props.baseCurrency}
            onQuery={props.onQuery}
            onPick={pickOf(props.onPick)}
        />
    );
}

function NewTitle({ props, held }: { readonly props: TitleStepInput; readonly held: readonly AssetOption[] }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const headingId: string = useId();
    const options: readonly SegmentedOption<TitleTab>[] = [
        { value: 'bank', label: t('where.bankTitles') },
        { value: 'treasury', label: t('where.treasury') }
    ];
    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-3">
            <h3 id={headingId} className="text-sm font-semibold text-content">
                {held.length > 0 ? t('where.orNewTitle') : t('where.newTitle')}
            </h3>
            <SegmentedControl
                label={t('where.newTitleKind')}
                options={options}
                value={props.tab}
                onChange={props.onTab}
                className="self-start"
            />
            {props.tab === 'bank' ? (
                <BankTitleForm input={{ ...props, formId: props.bankFormId }} />
            ) : (
                <TreasuryList props={props} held={held} />
            )}
        </section>
    );
}

export interface TitleStepProps {
    readonly input: TitleStepInput;
}

export function TitleStep({ input: props }: TitleStepProps): ReactElement {
    const held: readonly AssetOption[] = heldOptions(props.holdings, props.assetClass.id, TREASURY_GROUP);
    return (
        <div className="flex flex-col gap-5">
            <AboveTargetNote row={props.row} />
            <HeldTitles held={held} props={props} />
            <NewTitle props={props} held={held} />
        </div>
    );
}
