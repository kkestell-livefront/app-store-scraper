import { describe, it, expect } from 'bun:test';
import app from '@/apple/app';
import { apple } from '@/index';

const LIVE_APP_ID = '284882215';
const LIVE_APP_BUNDLE_ID = 'com.facebook.Facebook';
const NON_EXISTENT_APP_ID = '999999999999';

describe('app (integration)', () => {
    it('should fetch and return details for a valid app ID', async () => {
        const result = await app({ id: LIVE_APP_ID });

        expect(result.id).toBe(Number(LIVE_APP_ID));
        expect(result.appId).toBe(LIVE_APP_BUNDLE_ID);
        expect(typeof result.title).toBe('string');
        expect(result.url).toContain(LIVE_APP_ID);
        expect(typeof result.price).toBe('number');
    }, 10000);

    it('should throw an error for a non-existent app ID', () => {
        return expect(app({ id: NON_EXISTENT_APP_ID })).rejects.toThrow('App not found (404)');
    }, 10000);

    it('should throw an error if no id or appId is provided', () => {
        return expect(app({})).rejects.toThrow('Either id or appId is required');
    });
});
