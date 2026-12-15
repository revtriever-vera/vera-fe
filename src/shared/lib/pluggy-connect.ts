export interface PluggyConnectOptions {
    readonly connectToken: string;
    readonly connectorId: number;
    readonly language: string;
    readonly onSuccess: (itemId: string) => void;
    readonly onClose: () => void;
}

export interface PluggyConnectWidget {
    readonly close: () => Promise<void>;
}

interface WidgetItem {
    readonly item: { readonly id: string };
}

export async function openPluggyConnect(options: PluggyConnectOptions): Promise<PluggyConnectWidget> {
    const { PluggyConnect } = await import('pluggy-connect-sdk');
    const widget: InstanceType<typeof PluggyConnect> = new PluggyConnect({
        connectToken: options.connectToken,
        selectedConnectorId: options.connectorId,
        includeSandbox: false,
        language: options.language,
        theme: 'light',
        onSuccess: (data: WidgetItem): void => {
            options.onSuccess(data.item.id);
        },
        onClose: options.onClose
    });
    await widget.init();
    return {
        close: async (): Promise<void> => {
            await widget.destroy();
        }
    };
}
