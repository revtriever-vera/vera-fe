import { z } from 'zod';
import { NET_WORTH_DIALOGS } from '../lib/card-dialog';

export const netWorthDialogSchema = z.enum([NET_WORTH_DIALOGS.contribute, NET_WORTH_DIALOGS.targets]).optional().catch(undefined);

export const contributionAmountSchema = z.number().positive().optional().catch(undefined);
