import { describe, expect, it, vi, type Mock } from 'vitest';
import { openPluggyConnect, type PluggyConnectWidget } from './pluggy-connect';

interface FakeProps {
    readonly connectToken: string;
    readonly selectedConnectorId: number;
    readonly language: string;
    readonly includeSandbox: boolean;
    readonly theme: string;
    readonly onSuccess: (data: { readonly item: { readonly id: string } }) => void;
    readonly onClose: () => void;
}

const sdk: { props: FakeProps | null; init: Mock<() => Promise<void>>; destroy: Mock<() => Promise<void>> } = vi.hoisted(() => ({
    props: null,
    init: vi.fn((): Promise<void> => Promise.resolve()),
    destroy: vi.fn((): Promise<void> => Promise.resolve())
}));

vi.mock('pluggy-connect-sdk', () => ({
    PluggyConnect: class {
        public readonly init: () => Promise<void> = sdk.init;
        public readonly destroy: () => Promise<void> = sdk.destroy;
        public constructor(props: FakeProps) {
            sdk.props = props;
        }
    }
}));

describe('openPluggyConnect', () => {
    it('abre o widget com o token, sem sandbox, e entrega só o id do item', async () => {
        const onSuccess: (itemId: string) => void = vi.fn();
        const onClose: () => void = vi.fn();
        const widget: PluggyConnectWidget = await openPluggyConnect({
            connectToken: 'token-1',
            connectorId: 17,
            language: 'pt',
            onSuccess,
            onClose
        });

        expect(sdk.init).toHaveBeenCalledOnce();
        expect(sdk.props).toMatchObject({
            connectToken: 'token-1',
            selectedConnectorId: 17,
            language: 'pt',
            includeSandbox: false,
            theme: 'light'
        });
        sdk.props?.onSuccess({ item: { id: 'item-1' } });
        sdk.props?.onClose();
        expect(onSuccess).toHaveBeenCalledWith('item-1');
        expect(onClose).toHaveBeenCalledOnce();

        await widget.close();
        expect(sdk.destroy).toHaveBeenCalledOnce();
    });
});
