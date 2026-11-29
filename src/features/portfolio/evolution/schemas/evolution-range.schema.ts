import { z } from 'zod';
import { EVOLUTION_RANGES } from '../types';

export const evolutionRangeSchema = z.enum(EVOLUTION_RANGES).optional().catch(undefined);
