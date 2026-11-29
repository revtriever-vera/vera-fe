import { z } from 'zod';
import { REPORT_YEAR_BOUNDS } from '../types';

export const reportYearSchema = z.coerce.number().int().min(REPORT_YEAR_BOUNDS.min).max(REPORT_YEAR_BOUNDS.max).optional().catch(undefined);

export const reportYearRangeSchema = z.object({ minYear: z.number().int(), maxYear: z.number().int() });
