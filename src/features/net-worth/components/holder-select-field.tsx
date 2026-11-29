import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SelectMenu, type SelectChoice } from '@/shared/ui/select-menu';
import { useNetWorthPeople, type NetWorthPeople } from '../lib/net-worth-people';
import { HOLDER_WHOLE_ACCOUNT, type NetWorthPerson } from '../types';

export interface HolderSelectFieldProps {
    readonly value: string;
    readonly onChange: (value: string) => void;
}

export function HolderSelectField({ value, onChange }: HolderSelectFieldProps): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { people, multi }: NetWorthPeople = useNetWorthPeople();
    const labelId: string = useId();
    if (!multi) {
        return null;
    }
    const choices: readonly SelectChoice[] = [
        { value: HOLDER_WHOLE_ACCOUNT, label: t('row.wholeAccount'), warning: null },
        ...people.map((person: NetWorthPerson): SelectChoice => ({ value: person.userId, label: person.name, warning: null }))
    ];
    return (
        <div className="flex flex-col gap-1.5">
            <span id={labelId} className="text-sm font-medium text-content">
                {t('form.holder')}
            </span>
            <SelectMenu value={value} choices={choices} placeholder={t('form.holder')} ariaLabelledBy={labelId} onChange={onChange} />
        </div>
    );
}
