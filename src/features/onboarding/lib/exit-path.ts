import { HOME_PATH, MODULE_HOME_PATHS, NET_WORTH_PATH, type ConversationModules } from '../types';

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
