import type { PendingPathOverrides } from './pending-schema';
import type { paths } from './schema';

export type ApiPaths = Omit<paths, keyof PendingPathOverrides> & PendingPathOverrides;
