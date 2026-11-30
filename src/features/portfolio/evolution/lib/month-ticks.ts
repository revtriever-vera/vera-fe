import { PLOT_WIDTH, xAt } from '@/shared/lib/chart-scale';
import type { XTick } from '@/shared/ui/chart-frame';

const MAX_LABELS: number = 12;

export function monthTicks(labels: readonly string[]): readonly XTick[] {
    const step: number = Math.max(1, Math.ceil(labels.length / MAX_LABELS));
    return labels.flatMap((label: string, index: number): readonly XTick[] => {
        const shown: boolean = index % step === 0 || index === labels.length - 1;
        if (!shown) {
            return [];
        }
        return [{ key: String(index), label, ratio: xAt(index, labels.length) / PLOT_WIDTH, narrowHidden: (index / step) % 2 === 1 }];
    });
}
