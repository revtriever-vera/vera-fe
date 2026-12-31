type ObserverRecord = {
    readonly callback: IntersectionObserverCallback;
    readonly targets: Set<Element>;
    readonly instance: IntersectionObserver;
};

const records: ObserverRecord[] = [];

class StubIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin: string;
    readonly thresholds: readonly number[] = [0];
    private readonly record: ObserverRecord;

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        this.rootMargin = options?.rootMargin ?? '0px';
        this.record = { callback, targets: new Set<Element>(), instance: this };
        records.push(this.record);
    }

    observe(target: Element): void {
        this.record.targets.add(target);
    }

    unobserve(target: Element): void {
        this.record.targets.delete(target);
    }

    disconnect(): void {
        this.record.targets.clear();
    }

    takeRecords(): IntersectionObserverEntry[] {
        return [];
    }
}

export function installIntersectionObserverStub(): void {
    globalThis.IntersectionObserver = StubIntersectionObserver;
}

export function resetIntersectionObserverStub(): void {
    records.length = 0;
}

export function observedElements(): readonly Element[] {
    return records.flatMap((record: ObserverRecord): Element[] => [...record.targets]);
}

export function triggerIntersection(target: Element, intersects: boolean | ((observer: IntersectionObserver) => boolean)): void {
    records
        .filter((record: ObserverRecord): boolean => record.targets.has(target))
        .forEach((record: ObserverRecord): void => {
            const isIntersecting: boolean = typeof intersects === 'boolean' ? intersects : intersects(record.instance);
            const entry: IntersectionObserverEntry = { target, isIntersecting } as IntersectionObserverEntry;
            record.callback([entry], record.instance);
        });
}
