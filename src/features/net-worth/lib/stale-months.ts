const ISO_DAY: RegExp = /^(\d{4})-(\d{2})-(\d{2})/;

interface CivilDay {
    readonly year: number;
    readonly month: number;
    readonly day: number;
}

function civilDayOf(iso: string): CivilDay | null {
    const match: RegExpExecArray | null = ISO_DAY.exec(iso);
    if (match === null) {
        return null;
    }
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export function monthsSince(fromIso: string, toIso: string): number {
    const from: CivilDay | null = civilDayOf(fromIso);
    const to: CivilDay | null = civilDayOf(toIso);
    if (from === null || to === null) {
        return 1;
    }
    const months: number = (to.year - from.year) * 12 + (to.month - from.month) - (to.day < from.day ? 1 : 0);
    return Math.max(1, months);
}
