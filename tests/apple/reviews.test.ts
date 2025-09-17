import { describe, it, expect } from 'bun:test';
import reviews from '@/apple/reviews';

const LIVE_APP_ID = '284882215';
const NON_EXISTENT_APP_ID = '999999999999';

describe('reviews (integration)', () => {
    it('should fetch and return reviews for a valid app ID', async () => {
        const results = await reviews({ id: LIVE_APP_ID, country: 'us' });
        expect(Array.isArray(results)).toBe(true);

        // Destructure the first review to check its structure if it exists.
        const [review] = results;
        if (review) {
            expect(typeof review.id).toBe('string');
            expect(typeof review.userName).toBe('string');
            expect(typeof review.title).toBe('string');
            expect(typeof review.text).toBe('string');
            expect(typeof review.score).toBe('number');
            expect(review.score).toBeGreaterThanOrEqual(1);
            expect(review.score).toBeLessThanOrEqual(5);
        }
    }, 10000);

    it('should return an empty array for an app that does not exist', async () => {
        const results = await reviews({ id: NON_EXISTENT_APP_ID });
        expect(results).toEqual([]);
    }, 10000);

    it('should throw an error if no id or appId is provided', () => {
        return expect(reviews({})).rejects.toThrow('Either id or appId is required');
    });

    it('should throw an error for an invalid page number', () => {
        return expect(reviews({ id: LIVE_APP_ID, page: 0 })).rejects.toThrow('Page cannot be lower than 1');
    });

    it('should throw an error for an invalid sort option', () => {
        // Cast to any to bypass TypeScript's type checking for the test
        const invalidOpts: any = { id: LIVE_APP_ID, sort: 'invalidSort' };
        return expect(reviews(invalidOpts)).rejects.toThrow('Invalid sort specified: invalidSort');
    });
});
