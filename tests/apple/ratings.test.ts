import { describe, it, expect } from 'bun:test';
import ratings from '@/apple/ratings';

const LIVE_APP_ID = '284882215';
const NON_EXISTENT_APP_ID = '999999999999';

describe('ratings (integration)', () => {
    it('should fetch and return ratings for a valid app ID', async () => {
        const result = await ratings({ id: LIVE_APP_ID, country: 'us' });

        expect(typeof result.ratings).toBe('number');
        expect(result.ratings).toBeGreaterThan(0);
        expect(result.histogram).toBeObject();
        expect(result.histogram).toContainKeys([1, 2, 3, 4, 5]);
        expect(typeof result.histogram[5]).toBe('number');
    }, 10000);

    it('should throw an error for a non-existent app ID', () => {
        return expect(ratings({ id: NON_EXISTENT_APP_ID })).rejects.toThrow('Request failed with status 404');
    }, 10000);
});
