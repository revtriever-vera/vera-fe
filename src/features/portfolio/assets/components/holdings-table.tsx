import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Table, type TableColumn } from '@/shared/ui/table';
import { usePeople, type PeopleState } from '../../lib/people-context';
import type { AssetClassView, HoldingView } from '../../types';
import { AssetCell, QuantityOrTitle } from './asset-cell';
import { ClassSelectCell } from './class-select-cell';
import { HolderCell } from './holder-cell';
import { hasManualPrice } from '../lib/manual-price';
import { HoldingRowActions } from './holding-row-actions';
import type { HoldingsListProps } from './holdings-list.types';
import { QuantityCell } from './quantity-cell';
import { SourceCell } from './source-cell';
import { ValueCell } from './value-cell';

type Translate = UseTranslationResponse<'portfolioAssets', undefined>['t'];

function holderColumn(label: string): TableColumn<HoldingView> {
    return {
        key: 'holder',
        header: label,
        render: (holding: HoldingView): ReactElement | null => <HolderCell holding={holding} />
    };
}

function identityColumns(
    t: Translate,
    classes: readonly AssetClassView[],
    onCompleteIssuer: HoldingsListProps['onCompleteIssuer'],
    holder: readonly TableColumn<HoldingView>[]
): readonly TableColumn<HoldingView>[] {
    const classOf = (holding: HoldingView): AssetClassView | undefined =>
        classes.find((item: AssetClassView): boolean => item.id === holding.classId);
    return [
        {
            key: 'asset',
            header: t('columns.asset'),
            render: (holding: HoldingView): ReactElement => <AssetCell holding={holding} assetClass={classOf(holding)} />
        },
        {
            key: 'class',
            header: t('columns.class'),
            render: (holding: HoldingView): ReactElement => <ClassSelectCell holding={holding} classes={classes} />
        },
        ...holder,
        {
            key: 'quantity',
            header: t('columns.quantity'),
            render: (holding: HoldingView): ReactElement => (
                <QuantityOrTitle
                    holding={holding}
                    quantity={<QuantityCell key={holding.quantity} holding={holding} />}
                    onCompleteIssuer={onCompleteIssuer}
                />
            )
        }
    ];
}

function valueColumns(
    t: Translate,
    {
        baseCurrency,
        onEdit,
        onRemove,
        onPrice,
        pricedAssets
    }: Pick<HoldingsListProps, 'baseCurrency' | 'onEdit' | 'onRemove' | 'onPrice' | 'pricedAssets'>
): readonly TableColumn<HoldingView>[] {
    return [
        {
            key: 'value',
            header: t('columns.value'),
            render: (holding: HoldingView): ReactElement => <ValueCell holding={holding} baseCurrency={baseCurrency} onPrice={onPrice} />
        },
        {
            key: 'source',
            header: t('columns.source'),
            render: (holding: HoldingView): ReactElement => <SourceCell holding={holding} />
        },
        {
            key: 'actions',
            header: t('columns.actions'),
            render: (holding: HoldingView): ReactElement => (
                <HoldingRowActions
                    holding={holding}
                    onEdit={onEdit}
                    onRemove={onRemove}
                    onPrice={onPrice}
                    priced={hasManualPrice(holding, pricedAssets)}
                />
            )
        }
    ];
}

function withoutActions(columns: readonly TableColumn<HoldingView>[]): readonly TableColumn<HoldingView>[] {
    return columns.filter((column: TableColumn<HoldingView>): boolean => column.key !== 'actions');
}

const MIN_WIDTH: string = 'min-w-[60rem]';

export function HoldingsTable({ holdings, classes, onCompleteIssuer, ...rest }: HoldingsListProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const { canEdit } = useRole();
    const { multi }: PeopleState = usePeople();
    const { t: tp }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const holder: readonly TableColumn<HoldingView>[] = multi ? [holderColumn(tp('holder.column'))] : [];
    const allColumns: readonly TableColumn<HoldingView>[] = [
        ...identityColumns(t, classes, onCompleteIssuer, holder),
        ...valueColumns(t, rest)
    ];
    const columns: readonly TableColumn<HoldingView>[] = canEdit ? allColumns : withoutActions(allColumns);
    return (
        <Table
            label={t('page.tableLabel')}
            columns={columns}
            rows={holdings}
            rowKey={(holding: HoldingView): string => `${holding.kind}-${holding.id}`}
            minWidthClass={MIN_WIDTH}
        />
    );
}
