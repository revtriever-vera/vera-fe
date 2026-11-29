import { useId, type ReactElement } from 'react';
import { Switch } from '@/shared/ui/switch';

export interface NoticeSwitchRowProps {
    readonly title: string;
    readonly detail: string;
    readonly checked: boolean;
    readonly busy: boolean;
    readonly onCheckedChange: (next: boolean) => void;
}

export function NoticeSwitchRow({ title, detail, checked, busy, onCheckedChange }: NoticeSwitchRowProps): ReactElement {
    const detailId: string = useId();
    return (
        <li className="flex items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium text-content">{title}</span>
                <span id={detailId} className="text-sm text-pretty text-content-muted">
                    {detail}
                </span>
            </div>
            <Switch checked={checked} busy={busy} label={title} describedBy={detailId} onCheckedChange={onCheckedChange} />
        </li>
    );
}
