import { HOME_PATH, MODULE_HOME_PATHS, type ConversationModules } from '../types';

export function exitPathFor(modules: ConversationModules): string {
    if (modules.portfolio) {
        return MODULE_HOME_PATHS.portfolio;
    }
    return modules.spending ? MODULE_HOME_PATHS.spending : HOME_PATH;
}
