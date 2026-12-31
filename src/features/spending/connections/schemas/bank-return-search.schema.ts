import { z } from 'zod';

const optionalNonEmpty = z
    .preprocess((value: unknown): unknown => (typeof value === 'string' ? value.trim() : undefined), z.string().min(1).optional())
    .catch(undefined);

const optionalFlag = z
    .preprocess((value: unknown): unknown => {
        if (typeof value === 'boolean') {
            return value;
        }
        if (typeof value === 'string') {
            const lowered: string = value.trim().toLowerCase();
            if (lowered === 'true' || lowered === '1') {
                return true;
            }
            if (lowered === 'false' || lowered === '0') {
                return false;
            }
        }
        return undefined;
    }, z.boolean().optional())
    .catch(undefined);

export const bankReturnSearchSchema = z.object({
    connection: optionalNonEmpty,
    error: optionalNonEmpty,
    status: optionalNonEmpty,
    cancelled: optionalFlag,
    canceled: optionalFlag
});

export type BankReturnSearch = z.infer<typeof bankReturnSearchSchema>;
