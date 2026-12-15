import {
    EXIT_SCREENS,
    HOME_PATH,
    MODULE_HOME_PATHS,
    NET_WORTH_PATH,
    PENDING_PATHS,
    type ConversationModules,
    type OnboardingConversation
} from '../types';

export function exitPathFor(modules: ConversationModules): string {
    if (modules.portfolio) {
        return MODULE_HOME_PATHS.portfolio;
    }
    return modules.spending ? MODULE_HOME_PATHS.spending : HOME_PATH;
}

export function homePathFor(modules: ConversationModules): string {
    const path: string = exitPathFor(modules);
    return path === HOME_PATH ? NET_WORTH_PATH : path;
}

export function leavePathFor(conversation: Pick<OnboardingConversation, 'modules' | 'exitScreen'>): string {
    if (conversation.exitScreen === EXIT_SCREENS.targets && conversation.modules.portfolio) {
        return PENDING_PATHS.targets;
    }
    return exitPathFor(conversation.modules);
}
