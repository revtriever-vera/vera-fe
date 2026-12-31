import { ChevronRight } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { MessageView } from '../types';
import { AssistantMessages } from './assistant-messages';

export interface AssistantSetupHistoryProps {
    readonly messages: readonly MessageView[];
    readonly onRetry: (text: string) => void;
}

export function AssistantSetupHistory({ messages, onRetry }: AssistantSetupHistoryProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const [open, setOpen] = useState<boolean>(false);
    const regionId: string = useId();
    return (
        <div className="flex flex-col gap-3">
            <Button
                variant="ghost"
                size="sm"
                className="self-start"
                aria-expanded={open}
                aria-controls={regionId}
                onClick={(): void => {
                    setOpen(!open);
                }}
            >
                <ChevronRight className={open ? 'size-4 rotate-90' : 'size-4'} aria-hidden="true" />
                {open ? t('setupHistory.hide') : t('setupHistory.show')}
            </Button>
            <div id={regionId} hidden={!open}>
                {open ? <AssistantMessages messages={messages} onRetry={onRetry} /> : null}
            </div>
        </div>
    );
}
