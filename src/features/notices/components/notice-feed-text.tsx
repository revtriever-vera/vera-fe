import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { cn } from '@/shared/lib/cn';
import { internalPath } from '../lib/notice-feed';
import type { NoticeFeedItem } from '../types';

export interface NoticeFeedTextProps {
    readonly item: NoticeFeedItem;
    readonly className?: string;
    readonly onNavigate?: () => void;
}

export function NoticeFeedText({ item, className, onNavigate }: NoticeFeedTextProps): ReactElement {
    const path: string | null = internalPath(item.path);
    if (path === null) {
        return <span className={cn('text-content', className)}>{item.text}</span>;
    }
    return (
        <Link
            to={path}
            onClick={onNavigate}
            className={cn('text-content underline decoration-border-strong underline-offset-4 hover:decoration-current', className)}
        >
            {item.text}
        </Link>
    );
}
