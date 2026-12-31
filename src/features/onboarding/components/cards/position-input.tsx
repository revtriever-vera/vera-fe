import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Paperclip } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { usePositionPreview, type PreviewMutation } from '../../api/use-position-preview.mutation';
import { onboardingErrorMessage } from '../../lib/onboarding-error-message';
import { MAX_TEXT_LENGTH } from '../chat-composer';
import type { MessageCardProps } from './card-props';
import { AiConsentCard } from './ai-consent-card';
import { CardFrame } from './card-frame';
import { PositionReview } from './position-review';

interface InputProps extends MessageCardProps {
    readonly consent: boolean;
    readonly manual: ReactElement;
}
export function PositionInput(props: InputProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const [manual, setManual] = useState(false);
    if (props.consent) return <PositionConsent {...props} />;
    return (
        <>
            <div hidden={manual}>
                <PositionComposer
                    {...props}
                    onManual={() => {
                        setManual(true);
                    }}
                />
            </div>
            {manual ? (
                <>
                    <Button
                        variant="secondary"
                        size="lg"
                        disabled={props.busy}
                        onClick={() => {
                            setManual(false);
                        }}
                    >
                        {t('positionReturn')}
                    </Button>
                    {props.manual}
                </>
            ) : null}
        </>
    );
}

function PositionConsent(props: InputProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');

    return (
        <div className="flex flex-col gap-2">
            <AiConsentCard {...props} />
            <Button
                size="lg"
                disabled={props.busy}
                onClick={() => {
                    props.onAction({ type: 'AI_CONSENT', allow: true });
                }}
            >
                {t('positionAllow')}
            </Button>
            <Button
                size="lg"
                variant="secondary"
                disabled={props.busy}
                onClick={() => {
                    props.onAction({ type: 'AI_CONSENT', allow: false });
                }}
            >
                {t('positionManual')}
            </Button>
        </div>
    );
}
interface DraftProps {
    readonly file: File | null;
    readonly onFile: (value: File | null) => void;
    readonly text: string;
    readonly onText: (value: string) => void;
    readonly busy: boolean;
}
function PositionDraft({ file, onFile, text, onText, busy }: DraftProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    if (file !== null)
        return (
            <div className="flex flex-wrap items-center justify-between gap-2">
                <bdi>{file.name}</bdi>
                <Button
                    variant="secondary"
                    size="lg"
                    disabled={busy}
                    onClick={() => {
                        onFile(null);
                    }}
                >
                    {t('positionRemoveFile')}
                </Button>
            </div>
        );
    return (
        <>
            <label className="flex flex-col gap-2 font-semibold">
                {t('positionLabel')}
                <textarea
                    name="balances"
                    disabled={busy}
                    value={text}
                    rows={3}
                    maxLength={MAX_TEXT_LENGTH}
                    autoComplete="off"
                    className="w-full rounded-control border border-border-strong p-2 text-base font-normal focus-visible:outline-accent-strong"
                    placeholder={t('positionExample')}
                    onChange={(event) => {
                        onText(event.currentTarget.value);
                    }}
                />
            </label>
            <AttachFile busy={busy} onFile={onFile} />
        </>
    );
}

function PositionComposer({ busy, onAction, onManual }: MessageCardProps & { readonly onManual: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const [file, setFile] = useState<File | null>(null);
    const [text, setText] = useState('');
    const preview: PreviewMutation = usePositionPreview();
    const disabled: boolean = busy || preview.isPending;
    if (preview.data !== undefined) return <PositionReview preview={preview.data} busy={busy} onAction={onAction} onBack={preview.reset} />;
    return (
        <CardFrame open>
            <PositionDraft file={file} onFile={setFile} text={text} onText={setText} busy={disabled} />
            <p className="text-content-muted">{t('positionDisclosure')}</p>
            {preview.error !== null ? <p role="alert">{onboardingErrorMessage(t, preview.error)}</p> : null}
            <Button
                size="lg"
                className="h-auto min-h-11"
                loading={preview.isPending}
                disabled={disabled || (file === null && !text.trim())}
                onClick={() => {
                    preview.mutate(file ?? text.trim());
                }}
            >
                {preview.isPending ? t('positionReading') : t('positionSend')}
            </Button>
            <Button variant="ghost" size="lg" disabled={disabled} onClick={onManual}>
                {t('positionManual')}
            </Button>
        </CardFrame>
    );
}
function AttachFile({ busy, onFile }: Pick<DraftProps, 'busy' | 'onFile'>): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <label className="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-border px-2 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent-strong">
            <Paperclip className="size-4 shrink-0" aria-hidden="true" />
            {t('positionAttach')}
            <input
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                disabled={busy}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.heic"
                onChange={(event) => {
                    onFile(event.currentTarget.files?.[0] ?? null);
                }}
            />
        </label>
    );
}
