import type { ReactElement } from 'react';
import { ModuleTurnOnButton } from '@/features/settings/modules/components/module-turn-on-button';
import { SustainCard } from '@/features/sustain/components/sustain-card';

export function PortfolioSustain(): ReactElement {
    return <SustainCard screen="portfolio" moduleAction={<ModuleTurnOnButton module="spending" />} />;
}
