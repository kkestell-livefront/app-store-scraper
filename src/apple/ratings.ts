import { storeId } from './common.ts';
import { doRequest } from '../request.ts';

interface RatingsOptions {
    id: number | string;
    country?: string;
    requestOptions?: RequestInit;
}

interface RatingsResult {
    ratings: number;
    histogram: Record<number, number>;
}

function parseRatings(html: string): RatingsResult {
    const totalMatch = html.match(/class="rating-count".*?>\s*([0-9,.]+)/);
    const totalRatings = parseInt(totalMatch?.[1]?.replace(/[,.]/g, '') ?? '0', 10);

    const starMatches = html.matchAll(/<div class="vote.*?class="total".*?>\s*([0-9,.]+)/gs);
    const ratingsByStar = [...starMatches].map(match =>
        parseInt(match[1]?.replace(/[,.]/g, '') ?? '0', 10)
    );

    const histogram = ratingsByStar.reduce((acc, count, index) => {
        acc[5 - index] = count;
        return acc;
    }, {} as Record<number, number>);

    return { ratings: totalRatings, histogram };
}

export default async function ratings(opts: RatingsOptions): Promise<RatingsResult> {
    if (!opts.id) {
        throw Error('id is required');
    }

    const country = opts.country || 'us';
    const storeFront = storeId(country);
    const url = `https://itunes.apple.com/${country}/customer-reviews/id${opts.id}?displayable-kind=11`;

    const requestOptions: RequestInit = {
        ...opts.requestOptions,
        headers: {
            ...(opts.requestOptions?.headers || {}),
            'X-Apple-Store-Front': `${storeFront},12`
        }
    };

    const html = await doRequest(url, requestOptions);

    if (!html || html.length === 0) {
        throw Error('App not found (404) or page is empty');
    }

    return parseRatings(html);
}