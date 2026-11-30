import {
    Bitcoin,
    Briefcase,
    Building2,
    CalendarClock,
    ChartCandlestick,
    ChartColumn,
    Coins,
    CreditCard,
    FileText,
    Flag,
    Landmark,
    Layers,
    LifeBuoy,
    Megaphone,
    Receipt,
    Scale,
    ShieldAlert,
    ShieldCheck,
    Sprout,
    Target,
    Users,
    Wallet,
    type LucideIcon
} from 'lucide-react';
import type { LearnFeedKind, StudyTheme } from '../types';

export const COVER_TONES: readonly string[] = [
    'bg-class-1-soft text-class-1',
    'bg-class-2-soft text-class-2',
    'bg-class-3-soft text-class-3',
    'bg-accent-soft text-accent-strong',
    'bg-class-6-soft text-class-6',
    'bg-class-8-soft text-class-8',
    'bg-class-9-soft text-class-9',
    'bg-class-10-soft text-class-10',
    'bg-class-11-soft text-class-11',
    'bg-class-12-soft text-class-12',
    'bg-info-soft text-info',
    'bg-positive-soft text-positive'
];

const FIRST_TONE: string = 'bg-class-1-soft text-class-1';

export interface CoverArt {
    readonly icon: LucideIcon;
    readonly tone: string;
}

export const THEME_COVERS: Readonly<Record<StudyTheme, CoverArt>> = {
    comecar: { icon: Sprout, tone: 'bg-positive-soft text-positive' },
    renda_fixa: { icon: Landmark, tone: 'bg-class-1-soft text-class-1' },
    tesouro: { icon: Building2, tone: 'bg-class-9-soft text-class-9' },
    vencimento: { icon: CalendarClock, tone: 'bg-class-2-soft text-class-2' },
    fgc: { icon: ShieldCheck, tone: 'bg-class-6-soft text-class-6' },
    fiis: { icon: Building2, tone: 'bg-class-11-soft text-class-11' },
    acoes: { icon: ChartCandlestick, tone: 'bg-accent-soft text-accent-strong' },
    cripto: { icon: Bitcoin, tone: 'bg-class-8-soft text-class-8' },
    fundos: { icon: Layers, tone: 'bg-class-3-soft text-class-3' },
    diversificacao: { icon: Scale, tone: 'bg-class-10-soft text-class-10' },
    carteira_alvo: { icon: Target, tone: 'bg-class-1-soft text-class-1' },
    orcamento: { icon: Wallet, tone: 'bg-class-6-soft text-class-6' },
    dividas: { icon: CreditCard, tone: 'bg-class-12-soft text-class-12' },
    reserva: { icon: LifeBuoy, tone: 'bg-info-soft text-info' },
    objetivos: { icon: Flag, tone: 'bg-class-3-soft text-class-3' },
    impostos: { icon: Receipt, tone: 'bg-class-9-soft text-class-9' },
    golpes: { icon: ShieldAlert, tone: 'bg-class-11-soft text-class-11' }
};

export const KIND_COVERS: Readonly<Record<LearnFeedKind | 'other', CoverArt>> = {
    result: { icon: ChartColumn, tone: 'bg-class-1-soft text-class-1' },
    income: { icon: Coins, tone: 'bg-positive-soft text-positive' },
    relevant_fact: { icon: Megaphone, tone: 'bg-accent-soft text-accent-strong' },
    meeting: { icon: Users, tone: 'bg-class-2-soft text-class-2' },
    management: { icon: Briefcase, tone: 'bg-class-9-soft text-class-9' },
    routine: { icon: FileText, tone: 'bg-class-12-soft text-class-12' },
    other: { icon: FileText, tone: 'bg-class-12-soft text-class-12' }
};

const MONTH_PATTERN: RegExp = /^\d{4}-(\d{2})$/;
const RADIX: number = 10;

export function monthTone(month: string): string {
    const match: RegExpMatchArray | null = MONTH_PATTERN.exec(month);
    const index: number = match === null ? 0 : Number.parseInt(match[1] ?? '1', RADIX) - 1;
    return COVER_TONES[index % COVER_TONES.length] ?? FIRST_TONE;
}

const MONOGRAM_LENGTH: number = 4;

export function monogramOf(symbol: string): string {
    return symbol
        .replace(/[^\p{L}\p{N}]/gu, '')
        .slice(0, MONOGRAM_LENGTH)
        .toUpperCase();
}

export function httpsImage(url: string | null): string | null {
    if (url === null) {
        return null;
    }
    try {
        return new URL(url).protocol === 'https:' ? url : null;
    } catch {
        return null;
    }
}
