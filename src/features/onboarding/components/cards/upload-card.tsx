import { Upload } from 'lucide-react';
import { useState, type DragEvent, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { readUploadCard, type UploadCardFields } from '../../lib/card-fields';
import { acceptLabel } from '../../lib/upload-accept';
import type { CardFiles, MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';
import { DownloadGuide } from './download-guide';

interface DropZoneProps {
    readonly fields: UploadCardFields;
    readonly disabled: boolean;
    readonly files: CardFiles;
}

function droppedFile(event: DragEvent<HTMLElement>): File | undefined {
    return event.dataTransfer.files[0];
}

function useDropHandlers(
    disabled: boolean,
    onFile: (file: File) => void
): { readonly over: boolean; readonly handlers: Record<string, (event: DragEvent<HTMLElement>) => void> } {
    const [over, setOver] = useState<boolean>(false);
    return {
        over: over && !disabled,
        handlers: {
            onDragOver: (event: DragEvent<HTMLElement>): void => {
                event.preventDefault();
                setOver(true);
            },
            onDragLeave: (): void => {
                setOver(false);
            },
            onDrop: (event: DragEvent<HTMLElement>): void => {
                event.preventDefault();
                setOver(false);
                const file: File | undefined = droppedFile(event);
                if (!disabled && file !== undefined) {
                    onFile(file);
                }
            }
        }
    };
}

function DropZone({ fields, disabled, files }: DropZoneProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const { over, handlers } = useDropHandlers(disabled, files.send);
    const kinds: string | null = acceptLabel(fields.accept);
    return (
        <fieldset
            disabled={disabled}
            {...handlers}
            className={cn(
                'relative m-0 flex min-w-0 flex-col items-center gap-1.5 rounded-control border-[1.5px] border-dashed border-border-strong bg-surface-muted px-4 py-4 text-center transition-colors',
                over && 'border-accent bg-accent-soft'
            )}
        >
            <legend className="sr-only">{t('uploadZoneLabel')}</legend>
            <Upload className="size-5 text-content-subtle" aria-hidden="true" />
            <p className="m-0 text-sm font-bold">
                {fields.expect === '' ? t('uploadDropAny') : t('uploadDrop', { expect: fields.expect })}
            </p>
            <p className="m-0 text-xs text-content-subtle">{t('uploadOr')}</p>
            <Button
                variant="secondary"
                disabled={disabled}
                onClick={(): void => {
                    files.pick(fields.accept);
                }}
            >
                {t('uploadPick')}
            </Button>
            <p className="m-0 text-xs text-content-subtle">{kinds === null ? t('uploadLimitAny') : t('uploadLimit', { kinds })}</p>
        </fieldset>
    );
}

export function UploadCard({ card, open, busy, files }: MessageCardProps): ReactElement {
    const fields: UploadCardFields = readUploadCard(card);
    return (
        <CardFrame open={open}>
            {fields.guide === null ? null : <DownloadGuide guide={fields.guide} />}
            <DropZone fields={fields} disabled={!open || busy} files={files} />
        </CardFrame>
    );
}
