import { lookup } from './common.ts';

interface AppOptions {
    id?: number | string;
    appId?: string;
    country?: string;
    lang?: string;
    requestOptions?: RequestInit;
}

export default async function app(opts: AppOptions): Promise<any> {
    if (!opts.id && !opts.appId) {
        throw Error('Either id or appId is required');
    }

    const idField = opts.id ? 'id' : 'bundleId';
    const idValue = opts.id || opts.appId;

    const results = await lookup(
        [idValue!],
        idField,
        opts.country,
        opts.lang,
        opts.requestOptions
    );

    if (results.length === 0) {
        throw Error('App not found (404)');
    }

    // The function now returns the first result directly.
    return results[0];
}
