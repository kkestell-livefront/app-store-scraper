// A simple re-implementation of Ramda's path function.
export function path<T>(p: (string | number)[], obj: any): T | null {
    return p.reduce((xs, x) => (xs && xs[x] != null ? xs[x] : null), obj);
}

// Basic unescaping for common HTML entities.
function unescapeHtml(html: string): string {
    return html
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

export function descriptionHtmlLocalized(searchArray: any[]): string | null {
    const descriptionTranslation = path<string>([12, 0, 0, 1], searchArray);
    const descriptionOriginal = path<string>([72, 0, 1], searchArray);
    return descriptionTranslation || descriptionOriginal;
}

export function descriptionText(description: string): string {
    if (!description) {
        return '';
    }
    // Replace <br> with newlines, strip other tags, and unescape entities.
    const clean = description.replace(/<br>/g, '\r\n').replace(/<[^>]*>/g, '');
    return unescapeHtml(clean);
}

export function priceText(price: string): string {
    return price || 'Free';
}

export function normalizeAndroidVersion(androidVersionText: string): string {
    if (!androidVersionText) {
        return 'VARY';
    }
    const number = androidVersionText.split(' ')[0];
    if (!number) {
        return 'VARY';
    }
    return parseFloat(number) ? number : 'VARY';
}

export function buildHistogram(container: any[] | undefined): Record<number, number> {
    if (!container) {
        return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    }

    return {
        1: container[1]?.[1] ?? 0,
        2: container[2]?.[1] ?? 0,
        3: container[3]?.[1] ?? 0,
        4: container[4]?.[1] ?? 0,
        5: container[5]?.[1] ?? 0
    };
}

export function extractComments(data: any): any[] {
    // Comments can be in one of two paths, so we check for a valid structure in both.
    for (const dsPath of ['ds:8', 'ds:9']) {
        const root = path<any[]>([dsPath, 0], data);
        // Check for expected nested paths to confirm we have the right data structure.
        if (root && path([0, 1, 0], root) && path([10], root) && path([5, 0], root)) {
            return root.map(comment => path([4], comment)).slice(0, 5);
        }
    }
    return [];
}

export function extractFeatures(featuresArray: any[] | null): { title: string, description: string | null }[] {
    if (!featuresArray) {
        return [];
    }
    const features = featuresArray[2] || [];

    return features.map((feature: any[]) => ({
        title: feature[0],
        description: path([1, 0, 0, 1], feature)
    }));
}

interface Category {
    name: string;
    id: string;
}

export function extractCategories(searchArray: any[] | null, categories: Category[] = []): Category[] {
    if (!searchArray || searchArray.length === 0) {
        return categories;
    }

    if (searchArray.length >= 4 && typeof searchArray[0] === 'string') {
        categories.push({
            name: searchArray[0],
            id: searchArray[2]
        });
    } else {
        searchArray.forEach((sub) => {
            extractCategories(sub, categories);
        });
    }

    return categories;
}

