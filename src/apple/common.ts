import * as c from './constants.ts';
import { type RequestOptions, doRequest } from '../request.ts';

function cleanApp(app: any): any {
    return {
        id: app.trackId,
        appId: app.bundleId,
        title: app.trackName,
        url: app.trackViewUrl,
        description: app.description,
        icon: app.artworkUrl512 || app.artworkUrl100 || app.artworkUrl60,
        genres: app.genres,
        genreIds: app.genreIds,
        primaryGenre: app.primaryGenreName,
        primaryGenreId: app.primaryGenreId,
        contentRating: app.contentAdvisoryRating,
        languages: app.languageCodesISO2A,
        size: app.fileSizeBytes,
        requiredOsVersion: app.minimumOsVersion,
        released: app.releaseDate,
        updated: app.currentVersionReleaseDate || app.releaseDate,
        releaseNotes: app.releaseNotes,
        version: app.version,
        price: app.price,
        currency: app.currency,
        free: app.price === 0,
        developerId: app.artistId,
        developer: app.artistName,
        developerUrl: app.artistViewUrl,
        developerWebsite: app.sellerUrl,
        score: app.averageUserRating,
        reviews: app.userRatingCount,
        currentVersionScore: app.averageUserRatingForCurrentVersion,
        currentVersionReviews: app.userRatingCountForCurrentVersion,
        screenshots: app.screenshotUrls,
        ipadScreenshots: app.ipadScreenshotUrls,
        appletvScreenshots: app.appletvScreenshotUrls,
        supportedDevices: app.supportedDevices
    };
}

const LOOKUP_URL = 'https://itunes.apple.com/lookup';

async function lookup(
    ids: (string | number)[],
    idField: string = 'id',
    country: string = 'us',
    lang?: string,
    requestOptions?: RequestOptions
): Promise<any[]> {
    const langParam = lang ? `&lang=${lang}` : '';
    const joinedIds = ids.join(',');
    const url = `${LOOKUP_URL}?${idField}=${joinedIds}&country=${country}&entity=software${langParam}`;

    const textResponse = await doRequest(url, requestOptions);
    const data = JSON.parse(textResponse);

    if (!data.results) {
        return [];
    }

    const apps = data.results.filter((app: any) =>
        typeof app.wrapperType === 'undefined' || app.wrapperType === 'software'
    );

    return apps.map(cleanApp);
}

function storeId(countryCode?: string): string {
    const markets = c.markets;
    const defaultStore = '143441';
    if (!countryCode) {
        return defaultStore;
    }
    const key = countryCode.toUpperCase() as keyof typeof markets;
    return (markets[key] as number | undefined)?.toString() || defaultStore;
}

export {
    cleanApp,
    lookup,
    storeId
};
