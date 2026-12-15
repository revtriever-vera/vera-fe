import { createContext, type Context, type ComponentType, type ReactElement, type ReactNode } from 'react';

export interface SentFrameProps {
    readonly onClose: () => void;
    readonly children: ReactElement;
}

export interface ImportCorrections {
    readonly edits: readonly Readonly<Record<string, unknown>>[];
    readonly fixedIncome: readonly Readonly<Record<string, unknown>>[];
}

export interface ImportReviewProps {
    readonly preview: Readonly<Record<string, unknown>>;
    readonly renderActions: (corrections: ImportCorrections | null) => ReactElement;
}

export interface ScriptMessageProps {
    readonly message: {
        readonly id: string;
        readonly role: string;
        readonly text: string;
        readonly createdAt: string;
        readonly payload: Readonly<Record<string, unknown>> | null;
    };
}

export interface ConsentRequestProps {
    readonly onGranted: () => void;
}

export interface AssistantSlots {
    readonly ConsentRequest: ComponentType<ConsentRequestProps>;
    readonly SentFrame: ComponentType<SentFrameProps>;
    readonly ImportReview: ComponentType<ImportReviewProps>;
    readonly ScriptMessage: ComponentType<ScriptMessageProps>;
    readonly ScriptResume: ComponentType;
}

function NoConsentRequest(): ReactNode {
    return null;
}

function BareFrame({ children }: SentFrameProps): ReactElement {
    return children;
}

function NoImportReview({ renderActions }: ImportReviewProps): ReactElement {
    return renderActions(null);
}

function NoScriptMessage(): ReactNode {
    return null;
}

function NoScriptResume(): ReactNode {
    return null;
}

export const AssistantSlotsContext: Context<AssistantSlots> = createContext<AssistantSlots>({
    ConsentRequest: NoConsentRequest,
    SentFrame: BareFrame,
    ImportReview: NoImportReview,
    ScriptMessage: NoScriptMessage,
    ScriptResume: NoScriptResume
});
