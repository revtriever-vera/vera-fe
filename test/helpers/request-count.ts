import { server } from '../msw/server';

export function countRequests(pathSuffix: string): () => number {
    let count: number = 0;
    server.events.on('request:end', ({ request }: { readonly request: Request }): void => {
        if (new URL(request.url).pathname.endsWith(pathSuffix)) {
            count += 1;
        }
    });
    return (): number => count;
}
