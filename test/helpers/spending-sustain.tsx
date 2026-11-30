import type { ReactElement } from 'react';
import { ModuleTurnOnButton } from '@/features/settings/modules/components/module-turn-on-button';
import { SustainCard } from '@/features/sustain/components/sustain-card';

export function SpendingSustain(): ReactElement {
    return <SustainCard screen="spending" moduleAction={<ModuleTurnOnButton module="portfolio" />} />;
}
