const ANY_HOLDER: string = 'any';

export const taxReportKeys: {
    all: readonly ['taxReport'];
    report: (year: number, holder: string | undefined) => readonly ['taxReport', number, string];
} = {
    all: ['taxReport'] as const,
    report: (year: number, holder: string | undefined): readonly ['taxReport', number, string] =>
        [...taxReportKeys.all, year, holder ?? ANY_HOLDER] as const
};
