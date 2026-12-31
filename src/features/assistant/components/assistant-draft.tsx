import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { draftTextOf } from '../lib/draft-text';
import { toolActivityOf, type ToolActivity } from '../lib/tool-activity';
import type { MessageView } from '../types';
import { AnswerText } from './answer-text';

function WorkingLine({ activity }: { readonly activity: ToolActivity | null }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <p className="m-0 text-content-muted motion-safe:animate-pulse">
            {activity === null ? t('message.pending') : t(`message.activity.${activity}`)}
        </p>
    );
}

function WritingMark(): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <span className="flex items-center gap-1">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-content-subtle motion-safe:animate-pulse" />
            <span className="sr-only">{t('message.writing')}</span>
        </span>
    );
}

export function AssistantDraft({ message }: { readonly message: MessageView }): ReactElement {
    const text: string = draftTextOf(message.text);
    if (text === '') {
        return <WorkingLine activity={toolActivityOf(message.toolsUsed.at(-1) ?? null)} />;
    }
    return (
        <>
            <AnswerText text={text} />
            <WritingMark />
        </>
    );
}
