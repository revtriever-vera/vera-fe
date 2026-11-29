import type { InboxConfirmBody } from '../types';

interface IdPathOptions {
    readonly params: { readonly path: { readonly id: string } };
    readonly body?: InboxConfirmBody;
}

export function idPathOptions(id: string, body?: InboxConfirmBody): never {
    const options: IdPathOptions = body === undefined ? { params: { path: { id } } } : { params: { path: { id } }, body };
    return options as unknown as never;
}
