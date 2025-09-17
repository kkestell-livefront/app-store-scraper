import { doRequest } from '../request.ts';
import app from './app.ts';
import * as c from './constants.ts';

interface ReviewsOptions {
    id?: string | number;
    appId?: string;
    country?: string;
    sort?: typeof c.sort[keyof typeof c.sort];
    page?: number;
    requestOptions?: RequestInit;
}

export interface Review {
    id: string;
    userName: string;
    userUrl: string;
    version: string;
    score: number;
    title: string;
    text: string;
    url: string;
    updated: string;
}

function ensureArray<T>(value: T | T[] | undefined): T[] {
    if (!value) {
        return [];
    }
    return Array.isArray(value) ? value : [value];
}

function cleanList(rssResponse: any): Review[] {
    const reviews = ensureArray(rssResponse?.feed?.entry);
    if (reviews.length === 0) {
        return [];
    }
    // The first entry is app metadata, not a review.
    reviews.shift();

    return reviews.map((review: any) => ({
        id: review.id.label,
        userName: review.author.name.label,
        userUrl: review.author.uri.label,
        version: review['im:version'].label,
        score: parseInt(review['im:rating'].label, 10),
        title: review.title.label,
        text: review.content.label,
        url: review.link.attributes.href,
        updated: review.updated.label
    }));
}

function validate(opts: ReviewsOptions): void {
    if (!opts.id && !opts.appId) {
        throw Error('Either id or appId is required');
    }

    if (opts.sort && !Object.values(c.sort).includes(opts.sort)) {
        throw new Error(`Invalid sort specified: ${opts.sort}`);
    }

    if (opts.page !== undefined) {
        if (opts.page < 1) {
            throw new Error('Page cannot be lower than 1');
        }
        if (opts.page > 10) {
            throw new Error('Page cannot be greater than 10');
        }
    }
}

export default async function reviews(opts: ReviewsOptions): Promise<Review[]> {
    validate(opts);

    const appId = opts.id ?? (await app({ appId: opts.appId })).id;

    const country = opts.country || 'us';
    const page = opts.page || 1;
    const sort = opts.sort || c.sort.RECENT;

    const url = `https://itunes.apple.com/${country}/rss/customerreviews/page=${page}/id=${appId}/sortby=${sort}/json`;
    const response = await doRequest(url, opts.requestOptions);
    const data = JSON.parse(response);

    return cleanList(data);
}

