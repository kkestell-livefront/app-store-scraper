import { describe, it, expect } from 'bun:test';
import app from '@/google/app';

// A stable app ID for live testing, e.g., Gmail.
const LIVE_APP_ID = 'com.google.android.gm';
const NON_EXISTENT_APP_ID = 'com.not.a.real.app.for.sure';

describe('app (integration)', () => {
    it('should fetch and return details for a valid app ID', async () => {
        const result = await app({ appId: LIVE_APP_ID });
        console.log(result)
        expect(result.appId).toBe(LIVE_APP_ID);
        expect(result.title).toBe('Gmail');
        expect(typeof result.summary).toBe('string');
        expect(typeof result.score).toBe('number');
        expect(result.score).toBeGreaterThan(0);
        expect(result.url).toContain(LIVE_APP_ID);
    }, 20000); // Increase timeout for network requests

    it('should throw an error for a non-existent app ID', () => {
        return expect(app({ appId: NON_EXISTENT_APP_ID })).rejects.toThrow('Request failed with status 404');
    }, 20000);

    it('should throw an error if no appId is provided', () => {
        // Cast to any to bypass TypeScript's type checking for the test
        const invalidOpts: any = {};
        return expect(app(invalidOpts)).rejects.toThrow('appId missing');
    });
});
