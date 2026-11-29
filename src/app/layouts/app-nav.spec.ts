import { PieChart } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { activeNavId, APP_NAV_ITEMS, availableNavItems, navItemsFor, type NavItem } from './app-nav';

const ITEMS: readonly NavItem[] = [
    { id: 'overview', to: '/portfolio', labelKey: 'navPortfolioOverview', icon: PieChart },
    { id: 'assets', to: '/portfolio/assets', labelKey: 'navPortfolioAssets', icon: PieChart }
];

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

describe('APP_NAV_ITEMS', () => {
    it('has unique ids and paths', () => {
        expect(new Set(APP_NAV_ITEMS.map((item: NavItem): string => item.id)).size).toBe(APP_NAV_ITEMS.length);
        expect(new Set(APP_NAV_ITEMS.map((item: NavItem): string => item.to)).size).toBe(APP_NAV_ITEMS.length);
    });
});

describe('grupo Gastos', () => {
    const spending: readonly NavItem[] = APP_NAV_ITEMS.filter((item: NavItem): boolean => item.group === 'spending');

    it('tem os cinco itens, na ordem do menu, sem Conexões', () => {
        expect(spending.map((item: NavItem): string => item.to)).toEqual([
            '/spending',
            '/spending/transactions',
            '/spending/inbox',
            '/spending/recurring',
            '/spending/cuts'
        ]);
    });

    it('Transações, Extrato por e-mail e Assinaturas e contas carregam contador', () => {
        expect(spending.filter((item: NavItem): boolean => item.badge !== undefined).map((item: NavItem): string => item.id)).toEqual([
            'spending-transactions',
            'spending-inbox',
            'spending-recurring'
        ]);
    });

    it('marca o item mais específico em cada rota de gastos e nenhum em Regras', () => {
        expect(activeNavId('/spending', APP_NAV_ITEMS)).toBe('spending-summary');
        expect(activeNavId('/spending/transactions', APP_NAV_ITEMS)).toBe('spending-transactions');
        expect(activeNavId('/spending/recurring', APP_NAV_ITEMS)).toBe('spending-recurring');
        expect(activeNavId('/spending/inbox', APP_NAV_ITEMS)).toBe('spending-inbox');
        expect(activeNavId('/spending/connections', APP_NAV_ITEMS)).toBeNull();
        expect(activeNavId('/spending/rules', APP_NAV_ITEMS)).toBeNull();
    });
});

describe('grupo Carteira', () => {
    it('tem os cinco itens, com Objetivos depois de Onde aportar', () => {
        const portfolio: readonly NavItem[] = APP_NAV_ITEMS.filter((item: NavItem): boolean => item.group === 'portfolio');

        expect(portfolio.map((item: NavItem): string => item.to)).toEqual([
            '/portfolio',
            '/portfolio/targets',
            '/portfolio/contribution',
            '/portfolio/goals',
            '/portfolio/assets'
        ]);
    });

    it('marca Objetivos em /portfolio/goals', () => {
        expect(activeNavId('/portfolio/goals', APP_NAV_ITEMS)).toBe('portfolio-goals');
    });

    it('o menu tem só os dois grupos e dez itens', () => {
        expect(new Set(APP_NAV_ITEMS.map((item: NavItem) => item.group))).toEqual(new Set(['portfolio', 'spending']));
        expect(APP_NAV_ITEMS).toHaveLength(10);
    });
});

describe('navItemsFor', () => {
    function groups(items: readonly NavItem[]): ReadonlySet<NavItem['group']> {
        return new Set(items.map((item: NavItem) => item.group));
    }

    it('com os dois módulos ligados mostra o menu inteiro', () => {
        expect(navItemsFor(APP_NAV_ITEMS, { portfolio: true, spending: true })).toEqual(APP_NAV_ITEMS);
    });

    it('tira o grupo do módulo desligado', () => {
        expect(groups(navItemsFor(APP_NAV_ITEMS, { portfolio: true, spending: false }))).toEqual(new Set(['portfolio']));
        expect(groups(navItemsFor(APP_NAV_ITEMS, { portfolio: false, spending: true }))).toEqual(new Set(['spending']));
    });

    it('mantém os itens sem grupo', () => {
        const loose: NavItem = { id: 'loose', to: '/loose', labelKey: 'navPortfolioOverview', icon: PieChart };

        expect(navItemsFor([loose, ...APP_NAV_ITEMS], { portfolio: false, spending: false })).toEqual([loose]);
    });
});

describe('availableNavItems', () => {
    it('esconde Extrato por e-mail enquanto o recebimento não está disponível', () => {
        const ids = (available: boolean): string[] =>
            availableNavItems(APP_NAV_ITEMS, { spendingInbox: available }).map((item: NavItem): string => item.id);

        expect(ids(false)).not.toContain('spending-inbox');
        expect(ids(true)).toContain('spending-inbox');
        expect(ids(false)).toHaveLength(APP_NAV_ITEMS.length - 1);
    });
});
