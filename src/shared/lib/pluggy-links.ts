export type PluggyTarget = 'meu' | 'dashboard' | 'customization' | 'applications' | 'github';

export const PLUGGY_LINKS: Readonly<Record<PluggyTarget, string>> = {
    meu: 'https://meu.pluggy.ai',
    dashboard: 'https://dashboard.pluggy.ai',
    customization: 'https://dashboard.pluggy.ai/customization',
    applications: 'https://dashboard.pluggy.ai/applications',
    github: 'https://github.com/pluggyai/meu-pluggy'
};

export const PLUGGY_HOSTS: Readonly<Record<PluggyTarget, string>> = {
    meu: 'meu.pluggy.ai',
    dashboard: 'dashboard.pluggy.ai',
    customization: 'dashboard.pluggy.ai',
    applications: 'dashboard.pluggy.ai',
    github: 'github.com'
};
