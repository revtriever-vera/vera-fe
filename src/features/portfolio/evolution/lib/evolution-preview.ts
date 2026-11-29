import { EVOLUTION_STATUS, PREVIEW_STATE, type Evolution, type EvolutionPoint, type EvolutionStatus } from '../types';

export type PreviewView =
    | { readonly kind: typeof PREVIEW_STATE.loading }
    | { readonly kind: typeof PREVIEW_STATE.building }
    | { readonly kind: typeof PREVIEW_STATE.none }
    | {
          readonly kind: typeof PREVIEW_STATE.line;
          readonly points: readonly EvolutionPoint[];
          readonly todayMinor: number;
          readonly todayEstimatedBps: number;
          readonly currency: string;
      };

export interface PreviewSource {
    readonly data: Evolution | undefined;
    readonly failed: boolean;
    readonly sent: EvolutionStatus;
}

const LOADING: PreviewView = { kind: PREVIEW_STATE.loading };
const BUILDING: PreviewView = { kind: PREVIEW_STATE.building };
const NONE: PreviewView = { kind: PREVIEW_STATE.none };

function fromSent(sent: EvolutionStatus, failed: boolean): PreviewView {
    if (failed || sent === EVOLUTION_STATUS.empty) {
        return NONE;
    }
    return sent === EVOLUTION_STATUS.building ? BUILDING : LOADING;
}

export function previewView({ data, failed, sent }: PreviewSource): PreviewView {
    if (data === undefined) {
        return fromSent(sent, failed);
    }
    if (data.status === EVOLUTION_STATUS.building) {
        return BUILDING;
    }
    const last: EvolutionPoint | undefined = data.points.at(-1);
    if (data.status !== EVOLUTION_STATUS.ready || last === undefined) {
        return NONE;
    }
    return {
        kind: PREVIEW_STATE.line,
        points: data.points,
        todayMinor: last.totalMinor,
        todayEstimatedBps: last.quality.estimatedShareBps,
        currency: data.baseCurrency
    };
}
