import type { ReactElement } from 'react';

export function SpendingEmptyArt(): ReactElement {
    return (
        <svg className="h-auto w-24 shrink-0 min-[900px]:w-32" viewBox="0 0 120 96" aria-hidden="true">
            <ellipse cx="60" cy="89" rx="44" ry="5" fill="var(--color-surface-muted)" />
            <g transform="rotate(-7 52 46)">
                <rect
                    x="24"
                    y="8"
                    width="54"
                    height="72"
                    rx="8"
                    fill="var(--color-surface)"
                    stroke="var(--color-border-strong)"
                    strokeWidth="2"
                />
                <rect x="34" y="20" width="26" height="6" rx="3" fill="var(--color-accent)" />
                <rect x="34" y="33" width="34" height="4" rx="2" fill="var(--color-border)" />
                <rect x="34" y="43" width="34" height="4" rx="2" fill="var(--color-border)" />
                <rect x="34" y="53" width="22" height="4" rx="2" fill="var(--color-border)" />
                <rect x="34" y="65" width="34" height="6" rx="3" fill="var(--color-content)" />
            </g>
            <circle cx="88" cy="62" r="20" fill="var(--color-class-5)" />
            <circle cx="88" cy="62" r="14" fill="none" stroke="var(--color-surface)" strokeWidth="2.5" opacity="0.8" />
            <path
                d="M81.5 62.5l4.5 4.5 8.5-9"
                fill="none"
                stroke="var(--color-surface)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
