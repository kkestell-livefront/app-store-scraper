import { doRequest } from '../request';
import { parse as scriptDataParse, extractor as scriptDataExtractor } from './parsing.ts';
import { BASE_URL } from './constants';
import * as helper from './mapping.ts';

const PLAYSTORE_URL = `${BASE_URL}/store/apps/details`;

interface AppOptions {
    appId: string;
    lang?: string;
    country?: string;
    requestOptions?: RequestInit;
}

const MAPPINGS = {
    title: ['ds:5', 1, 2, 0, 0],
    description: {
        path: ['ds:5', 1, 2],
        fun: (val: any) => helper.descriptionText(helper.descriptionHtmlLocalized(val) ?? "")
    },
    descriptionHTML: {
        path: ['ds:5', 1, 2],
        fun: helper.descriptionHtmlLocalized
    },
    summary: ['ds:5', 1, 2, 73, 0, 1],
    installs: ['ds:5', 1, 2, 13, 0],
    minInstalls: ['ds:5', 1, 2, 13, 1],
    maxInstalls: ['ds:5', 1, 2, 13, 2],
    score: ['ds:5', 1, 2, 51, 0, 1],
    scoreText: ['ds:5', 1, 2, 51, 0, 0],
    ratings: ['ds:5', 1, 2, 51, 2, 1],
    reviews: ['ds:5', 1, 2, 51, 3, 1],
    histogram: {
        path: ['ds:5', 1, 2, 51, 1],
        fun: helper.buildHistogram
    },
    price: {
        path: ['ds:5', 1, 2, 57, 0, 0, 0, 0, 1, 0, 0],
        fun: (val: number) => val / 1000000 || 0
    },
    originalPrice: {
        path: ['ds:5', 1, 2, 57, 0, 0, 0, 0, 1, 1, 0],
        fun: (price: number) => price ? price / 1000000 : undefined
    },
    discountEndDate: ['ds:5', 1, 2, 57, 0, 0, 0, 0, 14, 1],
    free: {
        path: ['ds:5', 1, 2, 57, 0, 0, 0, 0, 1, 0, 0],
        fun: (val: number) => val === 0
    },
    currency: ['ds:5', 1, 2, 57, 0, 0, 0, 0, 1, 0, 1],
    priceText: {
        path: ['ds:5', 1, 2, 57, 0, 0, 0, 0, 1, 0, 2],
        fun: helper.priceText
    },
    available: {
        path: ['ds:5', 1, 2, 18, 0],
        fun: Boolean
    },
    offersIAP: {
        path: ['ds:5', 1, 2, 19, 0],
        fun: Boolean
    },
    IAPRange: ['ds:5', 1, 2, 19, 0],
    androidVersion: {
        path: ['ds:5', 1, 2, 140, 1, 1, 0, 0, 1],
        fun: helper.normalizeAndroidVersion
    },
    androidVersionText: {
        path: ['ds:5', 1, 2, 140, 1, 1, 0, 0, 1],
        fun: (version: string) => version || 'Varies with device'
    },
    developer: ['ds:5', 1, 2, 68, 0],
    developerId: {
        path: ['ds:5', 1, 2, 68, 1, 4, 2],
        fun: (devUrl: string) => devUrl?.split('id=')[1]
    },
    developerEmail: ['ds:5', 1, 2, 69, 1, 0],
    developerWebsite: ['ds:5', 1, 2, 69, 0, 5, 2],
    developerAddress: ['ds:5', 1, 2, 69, 2, 0],
    privacyPolicy: ['ds:5', 1, 2, 99, 0, 5, 2],
    developerInternalID: {
        path: ['ds:5', 1, 2, 68, 1, 4, 2],
        fun: (devUrl: string) => devUrl?.split('id=')[1]
    },
    genre: ['ds:5', 1, 2, 79, 0, 0, 0],
    genreId: ['ds:5', 1, 2, 79, 0, 0, 2],
    categories: {
        path: ['ds:5', 1, 2],
        fun: (searchArray: any) => {
            const categories = helper.extractCategories(helper.path([118], searchArray));
            if (categories.length === 0) {
                const name = helper.path<string>([79, 0, 0, 0], searchArray);
                const id = helper.path<string>([79, 0, 0, 2], searchArray);
                if (name && id) {
                    categories.push({ name, id });
                }
            }
            return categories;
        }
    },
    icon: ['ds:5', 1, 2, 95, 0, 3, 2],
    headerImage: ['ds:5', 1, 2, 96, 0, 3, 2],
    screenshots: {
        path: ['ds:5', 1, 2, 78, 0],
        fun: (screenshots: any[]) => {
            if (!screenshots?.length) return [];
            return screenshots.map(ss => helper.path([3, 2], ss));
        }
    },
    video: ['ds:5', 1, 2, 100, 0, 0, 3, 2],
    videoImage: ['ds:5', 1, 2, 100, 1, 0, 3, 2],
    contentRating: ['ds:5', 1, 2, 9, 0],
    contentRatingDescription: ['ds:5', 1, 2, 9, 2, 1],
    adSupported: {
        path: ['ds:5', 1, 2, 48],
        fun: Boolean
    },
    released: ['ds:5', 1, 2, 10, 0],
    updated: {
        path: ['ds:5', 1, 2, 145, 0, 1, 0],
        fun: (ts: number) => ts * 1000
    },
    version: {
        path: ['ds:5', 1, 2, 140, 0, 0, 0],
        fun: (val: string) => val || 'VARY'
    },
    recentChanges: ['ds:5', 1, 2, 144, 1, 1],
    comments: {
        path: [],
        fun: helper.extractComments
    },
    preregister: {
        path: ['ds:5', 1, 2, 18, 0],
        fun: (val: number) => val === 1
    }
};


export default async function app(opts: AppOptions): Promise<any> {
    if (!opts?.appId) {
        throw Error('appId missing');
    }

    const lang = opts.lang || 'en';
    const country = opts.country || 'us';

    const qs = new URLSearchParams({
        id: opts.appId,
        hl: lang,
        gl: country
    });
    const reqUrl = `${PLAYSTORE_URL}?${qs}`;

    const html = await doRequest(reqUrl, opts.requestOptions);
    const parsedData = scriptDataParse(html);
    const extractedData = scriptDataExtractor(MAPPINGS)(parsedData);

    return {
        ...extractedData,
        appId: opts.appId,
        url: reqUrl
    };
}
