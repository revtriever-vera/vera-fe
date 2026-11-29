import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { track } from '@/shared/lib/analytics';
import { buttonVariants } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { exampleKeys } from '../lib/example-keys';
import type { ExampleKey } from '../types';

export interface ExamplesCardProps {
    readonly veraNumber: string | null;
    readonly audioEnabled: boolean;
    readonly calendarConnected: boolean;
}

export function ExamplesCard({ veraNumber, audioEnabled, calendarConnected }: ExamplesCardProps): ReactElement {
    const { t }: UseTranslationResponse<'whatsapp', undefined> = useTranslation('whatsapp');
    const keys: readonly ExampleKey[] = exampleKeys({ audioEnabled, calendarConnected });
    return (
        <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-content">{t('examples.title')}</h2>
                {veraNumber === null ? null : (
                    <a
                        href={`https://wa.me/${veraNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(): void => {
                            track('whatsapp_open_clicked');
                        }}
                        className={buttonVariants({ size: 'sm' })}
                    >
                        {t('examples.open')}
                    </a>
                )}
            </div>
            {audioEnabled ? <p className="text-sm text-content-muted">{t('examples.audio')}</p> : null}
            <ul className="flex flex-col gap-1.5 text-sm text-content">
                {keys.map((key: ExampleKey): ReactElement => (
                    <li key={key}>{t(`examples.items.${key}`)}</li>
                ))}
            </ul>
            <p className="text-xs text-content-muted">{t('examples.noPayments')}</p>
        </Card>
    );
}
