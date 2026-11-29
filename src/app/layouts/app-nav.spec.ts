import { PieChart } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { activeNavId, APP_NAV_ITEMS, navItemsFor, type NavAvailability, type NavItem } from './app-nav';

const STUDY_ON: NavAvailability = { studyLibrary: true };
const STUDY_OFF: NavAvailability = { studyLibrary: false };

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
    it('abre com Patrimônio, sem grupo, para qualquer combinação de módulos', () => {
        expect(APP_NAV_ITEMS[0]).toMatchObject({ id: 'net-worth', to: '/net-worth', labelKey: 'navNetWorth' });
        expect(APP_NAV_ITEMS[0]?.group).toBeUndefined();
        for (const modules of [
            { portfolio: true, spending: true },
            { portfolio: true, spending: false },
            { portfolio: false, spending: true },
            { portfolio: false, spending: false }
        ]) {
            expect(navItemsFor(APP_NAV_ITEMS, modules, STUDY_OFF)[0]?.id).toBe('net-worth');
        }
    });

    it('has unique ids and paths', () => {
        expect(new Set(APP_NAV_ITEMS.map((item: NavItem): string => item.id)).size).toBe(APP_NAV_ITEMS.length);
        expect(new Set(APP_NAV_ITEMS.map((item: NavItem): string => item.to)).size).toBe(APP_NAV_ITEMS.length);
    });
});

describe('grupo Gastos', () => {
    const spending: readonly NavItem[] = APP_NAV_ITEMS.filter((item: NavItem): boolean => item.group === 'spending');

    it('tem os quatro itens, na ordem do menu, sem Conexões', () => {
        expect(spending.map((item: NavItem): string => item.to)).toEqual([
            '/spending',
            '/spending/transactions',
            '/spending/recurring',
            '/spending/cuts'
        ]);
    });

    it('Transações e Assinaturas e contas carregam contador', () => {
        expect(spending.filter((item: NavItem): boolean => item.badge !== undefined).map((item: NavItem): string => item.id)).toEqual([
            'spending-transactions',
            'spending-recurring'
        ]);
    });

    it('marca o item mais específico em cada rota de gastos e nenhum em Regras', () => {
        expect(activeNavId('/spending', APP_NAV_ITEMS)).toBe('spending-summary');
        expect(activeNavId('/spending/transactions', APP_NAV_ITEMS)).toBe('spending-transactions');
        expect(activeNavId('/spending/recurring', APP_NAV_ITEMS)).toBe('spending-recurring');
        expect(activeNavId('/spending/connections', APP_NAV_ITEMS)).toBeNull();
        expect(activeNavId('/spending/rules', APP_NAV_ITEMS)).toBeNull();
    });
});

describe('grupo Carteira', () => {
    it('tem os seis itens, com Objetivos depois de Onde aportar e Imposto de Renda no fim', () => {
        const portfolio: readonly NavItem[] = APP_NAV_ITEMS.filter((item: NavItem): boolean => item.group === 'portfolio');

        expect(portfolio.map((item: NavItem): string => item.to)).toEqual([
            '/portfolio',
            '/portfolio/targets',
            '/portfolio/contribution',
            '/portfolio/goals',
            '/portfolio/assets',
            '/portfolio/tax-report'
        ]);
    });

    it('marca Objetivos em /portfolio/goals', () => {
        expect(activeNavId('/portfolio/goals', APP_NAV_ITEMS)).toBe('portfolio-goals');
    });

    it('marca Imposto de Renda em /portfolio/tax-report', () => {
        expect(activeNavId('/portfolio/tax-report', APP_NAV_ITEMS)).toBe('portfolio-tax-report');
    });

    it('o menu tem Patrimônio e Aprender sem grupo, os dois grupos e doze itens', () => {
        expect(new Set(APP_NAV_ITEMS.map((item: NavItem) => item.group))).toEqual(new Set([undefined, 'portfolio', 'spending']));
        expect(APP_NAV_ITEMS).toHaveLength(12);
    });
});

describe('navItemsFor', () => {
    function groups(items: readonly NavItem[]): ReadonlySet<NavItem['group']> {
        return new Set(items.map((item: NavItem) => item.group));
    }

    it('com os dois módulos ligados mostra o menu inteiro', () => {
        expect(navItemsFor(APP_NAV_ITEMS, { portfolio: true, spending: true }, STUDY_ON)).toEqual(APP_NAV_ITEMS);
    });

    it('tira o grupo do módulo desligado', () => {
        expect(groups(navItemsFor(APP_NAV_ITEMS, { portfolio: true, spending: false }, STUDY_OFF))).toEqual(
            new Set([undefined, 'portfolio'])
        );
        expect(groups(navItemsFor(APP_NAV_ITEMS, { portfolio: false, spending: true }, STUDY_OFF))).toEqual(
            new Set([undefined, 'spending'])
        );
    });

    it('mantém os itens sem grupo', () => {
        const loose: NavItem = { id: 'loose', to: '/loose', labelKey: 'navPortfolioOverview', icon: PieChart };

        expect(
            navItemsFor([loose, ...APP_NAV_ITEMS], { portfolio: false, spending: false }, STUDY_OFF).map((item: NavItem): string => item.id)
        ).toEqual(['loose', 'net-worth']);
    });
});

describe('item Aprender', () => {
    function learnShown(modules: { portfolio: boolean; spending: boolean }, availability: NavAvailability): boolean {
        return navItemsFor(APP_NAV_ITEMS, modules, availability).some((item: NavItem): boolean => item.id === 'learn');
    }

    it('fica depois de Gastos, por último no menu', () => {
        expect(APP_NAV_ITEMS.at(-1)?.to).toBe('/learn');
    });

    it('aparece com os dois módulos e com cada um sozinho', () => {
        expect(learnShown({ portfolio: true, spending: true }, STUDY_ON)).toBe(true);
        expect(learnShown({ portfolio: true, spending: false }, STUDY_ON)).toBe(true);
        expect(learnShown({ portfolio: false, spending: true }, STUDY_ON)).toBe(true);
    });

    it('some quando a biblioteca não responde', () => {
        expect(learnShown({ portfolio: true, spending: true }, STUDY_OFF)).toBe(false);
    });

    it('marca Aprender em /learn e em /learn/<id>', () => {
        expect(activeNavId('/learn', APP_NAV_ITEMS)).toBe('learn');
        expect(activeNavId('/learn/b3-fgc', APP_NAV_ITEMS)).toBe('learn');
    });
});
