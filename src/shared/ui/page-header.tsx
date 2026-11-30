import { use, type ReactElement, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/shared/lib/cn';
import { PageHeaderSlotContext, type PageHeaderSlots } from '@/shared/lib/page-header/page-header-slot';

export interface PageHeaderProps {
    readonly title: ReactNode;
    readonly actions?: ReactNode;
    readonly headingRef?: Ref<HTMLHeadingElement>;
}

interface HeadingProps {
    readonly title: ReactNode;
    readonly headingRef?: Ref<HTMLHeadingElement>;
    readonly inBar: boolean;
}

function Heading({ title, headingRef, inBar }: HeadingProps): ReactElement {
    return (
        <h1
            ref={headingRef}
            tabIndex={-1}
            className={cn('min-w-0 font-extrabold outline-none', inBar ? 'truncate text-lg min-[861px]:text-xl' : 'text-2xl')}
        >
            {title}
        </h1>
    );
}

function InlineActions({ actions }: { readonly actions: ReactNode }): ReactElement {
    return <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>;
}

function placeActions(actions: ReactNode, slot: HTMLElement | null): ReactNode {
    if (actions === undefined || actions === null) {
        return null;
    }
    if (slot === null) {
        return <InlineActions actions={actions} />;
    }
    return createPortal(actions, slot);
}

export function PageHeader({ title, actions, headingRef }: PageHeaderProps): ReactElement {
    const slots: PageHeaderSlots = use(PageHeaderSlotContext);
    if (slots.title === null) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Heading title={title} headingRef={headingRef} inBar={false} />
                {placeActions(actions, null)}
            </div>
        );
    }
    return (
        <>
            {createPortal(<Heading title={title} headingRef={headingRef} inBar />, slots.title)}
            {placeActions(actions, slots.actions)}
        </>
    );
}
