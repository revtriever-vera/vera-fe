import { ApiError } from '@/shared/lib/api/api-error';
import type { CategorizeGroupResult, UncategorizedGroup } from '../../types';

const MISSING_ROUTE_STATUS: number = 404;

export function groupId(group: Pick<UncategorizedGroup, 'scope' | 'key' | 'direction' | 'currency'>): string {
    return [group.scope, group.direction, group.currency, group.key].join('|');
}

export function pendingGroups(groups: readonly UncategorizedGroup[], skipped: ReadonlySet<string>): readonly UncategorizedGroup[] {
    return groups.filter((group: UncategorizedGroup): boolean => !skipped.has(groupId(group)));
}

export function isMissingRoute(error: Error | null): boolean {
    return error instanceof ApiError && error.status === MISSING_ROUTE_STATUS;
}

export function isNewRule(result: CategorizeGroupResult): boolean {
    return result.rule.createdAt === result.rule.updatedAt;
}
