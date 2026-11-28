export class FileTooLargeError extends Error {
    public constructor(public readonly fileName: string) {
        super(`file larger than the upload limit: ${fileName}`);
        this.name = 'FileTooLargeError';
    }
}
