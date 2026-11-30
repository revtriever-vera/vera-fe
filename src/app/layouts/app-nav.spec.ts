import { PieChart } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import {
    activeAreaId,
    activeNavId,
    APP_NAV_AREAS,
    navAreaItems,
    navAreasFor,
    type NavArea,
    type NavAvailability,
    type NavItem
} from './app-nav';

const STUDY_ON: NavAvailability = { studyLibrary: true, spendingInbox: true };
const STUDY_OFF: NavAvailability = { studyLibrary: false, spendingInbox: true };
const ALL_MODULES: { portfolio: boolean; spending: boolean } = { portfolio: true, spending: true };

const ITEMS: readonly NavItem[] = [
    { id: 'overview', to: '/portfolio', labelKey: 'navPortfolioOverview', icon: PieChart },
    { id: 'assets', to: '/portfolio/assets', labelKey: 'navPortfolioAssets', icon: PieChart }
];

function area(id: string): NavArea | undefined {
    return APP_NAV_AREAS.find((candidate: NavArea): boolean => candidate.id === id);
}

function paths(id: string): readonly string[] {
    return (area(id)?.items ?? []).map((item: NavItem): string => item.to);
}

function areaIds(modules: { portfolio: boolean; spending: boolean }, availability: NavAvailability): readonly string[] {
    return navAreasFor(APP_NAV_AREAS, modules, availability).map((candidate: NavArea): string => candidate.id);
}

describe('activeNavId', () => {
    it('picks the most specific item', () => {
        expect(activeNavId('/portfolio/assets', ITEMS)).toBe('assets');
        expect(activeNavId('/portfolio/assets/42', ITEMS)).toBe('assets');
        expect(activeNavId('/portfolio', ITEMS)).toBe('overview');
    });

    it('returns null outside the menu', () => {
        expect(activeNavId('/outra', ITEMS)).toBeNull();
        expect(activeNavId('/portfolioX', ITEMS)).toBeNull();
    });
});

describe('APP_NAV_AREAS', () => {
    it('tem só os módulos principais: Patrimônio, Gastos e Aprender', () => {
        expect(APP_NAV_AREAS.map((candidate: NavArea): string => candidate.id)).toEqual(['net-worth', 'spending', 'learn']);
    });

    it('cada área abre na primeira subpágina', () => {
        expect(area('net-worth')?.to).toBe('/net-worth');
        expect(area('spending')?.to).toBe('/spending');
    });

    it('Patrimônio reúne o patrimônio e as telas da carteira, sem Visão geral e Evolução, que viraram a própria tela Patrimônio, e com Carteira-alvo e Onde aportar numa só, Aportar', () => {
        expect(paths('net-worth')).toEqual([
            '/net-worth',
            '/portfolio/contribution',
            '/portfolio/goals',
            '/portfolio/assets',
            '/portfolio/changes',
            '/portfolio/review',
            '/portfolio/tax-report'
        ]);
    });

    it('Gastos tem as seis subpáginas, com Regras no fim e sem Conexões', () => {
        expect(paths('spending')).toEqual([
            '/spending',
            '/spending/transactions',
            '/spending/inbox',
            '/spending/recurring',
            '/spending/cuts',
            '/spending/rules'
        ]);
    });

    it('Transações, Extrato por e-mail e Assinaturas e contas carregam contador', () => {
        expect(
            (area('spending')?.items ?? []).filter((item: NavItem): boolean => item.badge !== undefined).map((item: NavItem) => item.id)
        ).toEqual(['spending-transactions', 'spending-inbox', 'spending-recurring']);
    });

    it('leva o titular entre as telas da carteira que o filtram', () => {
        const carrying: readonly string[] = navAreaItems(APP_NAV_AREAS)
            .filter((item: NavItem): boolean => item.carrySearch?.includes('holder') === true)
            .map((item: NavItem): string => item.to);
        expect(carrying).toEqual([
            '/net-worth',
            '/portfolio/goals',
            '/portfolio/assets',
            '/portfolio/changes',
            '/portfolio/review',
            '/portfolio/tax-report'
        ]);
    });

    it('has unique ids and paths', () => {
        const items: readonly NavItem[] = navAreaItems(APP_NAV_AREAS);
        expect(new Set(items.map((item: NavItem): string => item.id)).size).toBe(items.length);
        expect(new Set(items.map((item: NavItem): string => item.to)).size).toBe(items.length);
    });
});

describe('activeAreaId', () => {
    it('marca Patrimônio no patrimônio e em toda a carteira', () => {
        expect(activeAreaId('/net-worth', APP_NAV_AREAS)).toBe('net-worth');
        expect(activeAreaId('/portfolio', APP_NAV_AREAS)).toBe('net-worth');
        expect(activeAreaId('/portfolio/review', APP_NAV_AREAS)).toBe('net-worth');
        expect(activeAreaId('/portfolio/get-started', APP_NAV_AREAS)).toBe('net-worth');
        expect(activeAreaId('/portfolio/classes/42', APP_NAV_AREAS)).toBe('net-worth');
    });

    it('marca Gastos nas telas de gastos e Aprender na biblioteca', () => {
        expect(activeAreaId('/spending/rules', APP_NAV_AREAS)).toBe('spending');
        expect(activeAreaId('/learn/b3-fgc', APP_NAV_AREAS)).toBe('learn');
        expect(activeAreaId('/settings/profile', APP_NAV_AREAS)).toBeNull();
    });

    it('marca a subpágina mais específica', () => {
        const items: readonly NavItem[] = navAreaItems(APP_NAV_AREAS);
        expect(activeNavId('/spending', items)).toBe('spending-summary');
        expect(activeNavId('/spending/rules', items)).toBe('spending-rules');
        expect(activeNavId('/portfolio/review', items)).toBe('portfolio-review');
        expect(activeNavId('/portfolio/contribution', items)).toBe('portfolio-contribution');
        expect(activeNavId('/portfolio/targets', items)).toBe('portfolio-contribution');
        expect(activeNavId('/portfolio/classes/42', items)).toBe('portfolio-contribution');
        expect(activeNavId('/portfolio/classesx', items)).toBeNull();
        expect(activeNavId('/portfolio', items)).toBe('net-worth');
        expect(activeNavId('/portfolio/evolution', items)).toBe('net-worth');
        expect(activeNavId('/spending/connections', items)).toBeNull();
    });
});

describe('navAreasFor', () => {
    it('com tudo ligado mostra as três áreas inteiras', () => {
        expect(navAreasFor(APP_NAV_AREAS, ALL_MODULES, STUDY_ON)).toEqual(APP_NAV_AREAS);
    });

    it('sem a carteira, Patrimônio fica só com o patrimônio', () => {
        const netWorth: NavArea | undefined = navAreasFor(APP_NAV_AREAS, { portfolio: false, spending: true }, STUDY_OFF)[0];
        expect(netWorth?.items.map((item: NavItem): string => item.id)).toEqual(['net-worth']);
    });

    it('tira Gastos com o módulo desligado e Aprender sem a biblioteca', () => {
        expect(areaIds({ portfolio: true, spending: false }, STUDY_ON)).toEqual(['net-worth', 'learn']);
        expect(areaIds(ALL_MODULES, STUDY_OFF)).toEqual(['net-worth', 'spending']);
    });

    it('esconde Extrato por e-mail enquanto o recebimento não está disponível', () => {
        const spending: NavArea | undefined = navAreasFor(APP_NAV_AREAS, ALL_MODULES, { studyLibrary: true, spendingInbox: false })[1];
        expect(spending?.items.map((item: NavItem): string => item.id)).not.toContain('spending-inbox');
    });
});
