import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { useDropzone, type DropzoneState, type FileError, type FileRejection } from 'react-dropzone';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Paperclip, X } from 'lucide-react';
import { INVESTMENT_IMPORT_ACCEPT, INVESTMENT_IMPORT_MAX_FILE_BYTES } from '@/shared/lib/investment-import-files';
import { Balloon } from '@/shared/ui/tooltip';
import { Button } from '@/shared/ui/button';

const TOO_LARGE_CODE: string = 'file-too-large';

export interface AssistantAttachment {
    readonly button: ReactElement;
    readonly status: ReactElement | null;
}

export interface AssistantAttachmentProps {
    readonly file: File | null;
    readonly openRequest?: number;
    readonly disabled?: boolean;
    readonly onPicked: (file: File) => void;
    readonly onClear: () => void;
}

function useOpenOnRequest(openRequest: number, open: () => void): void {
    const handled: RefObject<number> = useRef<number>(0);
    useEffect((): void => {
        if (openRequest > handled.current) {
            handled.current = openRequest;
            open();
        }
    }, [openRequest, open]);
}

function rejectionCodes(rejection: FileRejection | undefined): readonly string[] | null {
    return rejection === undefined ? null : rejection.errors.map((error: FileError): string => error.code);
}

function PickedFile({ file, onClear }: { readonly file: File; readonly onClear: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <div className="flex items-center gap-2 self-start rounded-control border border-border bg-surface-muted py-1 pr-1 pl-2.5 text-xs">
            <Paperclip className="size-3.5 shrink-0 text-content-muted" aria-hidden="true" />
            <span className="max-w-60 truncate font-semibold text-content">{file.name}</span>
            <button
                type="button"
                aria-label={t('composer.fileRemove', { name: file.name })}
                className="grid size-6 place-items-center rounded-control text-content-muted hover:bg-surface"
                onClick={onClear}
            >
                <X className="size-3.5" aria-hidden="true" />
            </button>
        </div>
    );
}

function AttachButton({ dropzone, disabled }: { readonly dropzone: DropzoneState; readonly disabled: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <>
            <input {...dropzone.getInputProps()} aria-label={t('composer.fileLabel')} />
            <Balloon text={t('composer.fileHint')}>
                <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="w-11 shrink-0 px-0"
                    disabled={disabled}
                    aria-label={t('composer.attach')}
                    onClick={dropzone.open}
                >
                    <Paperclip className="size-4" aria-hidden="true" />
                </Button>
            </Balloon>
        </>
    );
}

function RejectionNote({ codes }: { readonly codes: readonly string[] }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <span role="alert" className="text-2xs text-critical">
            {codes.includes(TOO_LARGE_CODE) ? t('composer.fileTooLarge') : t('composer.fileInvalidType')}
        </span>
    );
}

export function useAssistantAttachment({
    file,
    openRequest = 0,
    disabled = false,
    onPicked,
    onClear
}: AssistantAttachmentProps): AssistantAttachment {
    const dropzone: DropzoneState = useDropzone({
        accept: INVESTMENT_IMPORT_ACCEPT as Record<string, string[]>,
        maxSize: INVESTMENT_IMPORT_MAX_FILE_BYTES,
        multiple: false,
        noClick: true,
        noKeyboard: true,
        noDrag: true,
        onDropAccepted: (files: File[]): void => {
            const picked: File | undefined = files[0];
            if (picked !== undefined) {
                onPicked(picked);
            }
        }
    });
    useOpenOnRequest(openRequest, dropzone.open);
    const codes: readonly string[] | null = file === null ? rejectionCodes(dropzone.fileRejections[0]) : null;
    const rejection: ReactElement | null = codes === null ? null : <RejectionNote codes={codes} />;
    return {
        button: <AttachButton key={file === null ? 'empty' : 'picked'} dropzone={dropzone} disabled={disabled} />,
        status: file === null ? rejection : <PickedFile file={file} onClear={onClear} />
    };
}
