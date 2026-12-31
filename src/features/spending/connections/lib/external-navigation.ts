const HTTPS_PROTOCOL: string = 'https:';
const MAX_URL_LENGTH: number = 4096;

export function safeHttpsUrl(raw: string | null | undefined): string | null {
    const candidate: string = (raw ?? '').trim();
    if (candidate.length === 0 || candidate.length > MAX_URL_LENGTH) {
        return null;
    }
    try {
        const parsed: URL = new URL(candidate);
        const valid: boolean =
            parsed.protocol === HTTPS_PROTOCOL &&
            parsed.hostname.length > 0 &&
            parsed.username === '' &&
            parsed.password === '' &&
            parsed.href.length <= MAX_URL_LENGTH;
        return valid ? parsed.href : null;
    } catch {
        return null;
    }
}

export function navigateToExternalUrl(url: string): void {
    const safe: string | null = safeHttpsUrl(url);
    if (safe !== null) {
        window.location.assign(safe);
    }
}
