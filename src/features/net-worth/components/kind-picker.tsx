import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { KIND_ICONS } from '../lib/kind-icons';
import { NET_WORTH_KINDS, type NetWorthKind } from '../types';

export interface KindPickerProps {
    readonly onPick: (kind: NetWorthKind) => void;
}

const OPTION: string =
    'flex min-h-11 w-full items-center gap-3 rounded-control px-2 py-2 text-start text-sm font-medium text-content transition-colors hover:bg-surface-muted';

export function KindPicker({ onPick }: KindPickerProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const listRef: RefObject<HTMLUListElement | null> = useRef<HTMLUListElement>(null);
    useEffect((): void => {
        listRef.current?.querySelector('button')?.focus();
    }, []);
    return (
        <ul ref={listRef} aria-label={t('form.pickLabel')} className="flex flex-col">
            {NET_WORTH_KINDS.map((kind: NetWorthKind): ReactElement => {
                const Icon: (typeof KIND_ICONS)[NetWorthKind] = KIND_ICONS[kind];
                return (
                    <li key={kind}>
                        <button
                            type="button"
                            className={OPTION}
                            onClick={(): void => {
                                onPick(kind);
                            }}
                        >
                            <span
                                aria-hidden="true"
                                className="grid size-8 place-items-center rounded-control bg-surface-muted text-content-muted"
                            >
                                <Icon className="size-4" />
                            </span>
                            <span className="flex-1">{t(`kinds.${kind}`)}</span>
                            <ChevronRight aria-hidden="true" className="size-4 text-content-subtle" />
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
