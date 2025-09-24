import { describe, it, expect } from "bun:test";
import reviews, { constants, type ReviewsResponse } from "@/google/reviews";

const LIVE_APP_ID = "com.google.android.gm"; // Gmail

describe("google/play reviews scraper (integration)", () => {
  it(
    "throws when appId is missing",
    () => {
      // @ts-expect-error intentionally missing
      return expect(reviews({})).rejects.toThrow(/appId missing/i);
    },
    20000,
  );

  it(
    "fetches reviews without throwing and maps fields when present",
    async () => {
      const res: ReviewsResponse = await reviews({
        appId: LIVE_APP_ID,
        sort: constants.sort.NEWEST,
        lang: "en",
        country: "us",
        num: 5,
        paginate: false, // auto-follow until num or token exhaustion
      });

      expect(Array.isArray(res.data)).toBeTrue();
      expect(res.data.length).toBeLessThanOrEqual(5);
      expect(
        res.nextPaginationToken === null || typeof res.nextPaginationToken === "string",
      ).toBeTrue();

      if (res.data.length > 0) {
        const r = res.data[0];
        expect(typeof r.id).toBe("string");
        expect(typeof r.userName).toBe("string");
        expect(typeof r.score).toBe("number");
        expect(r.score).toBeGreaterThanOrEqual(0);
        expect(r.score).toBeLessThanOrEqual(5);
        expect(typeof r.text).toBe("string");
        expect(typeof r.date === "string" || r.date === null).toBeTrue();
        expect(r.url).toContain(`id=${LIVE_APP_ID}`);
      }
    },
    30000,
  );

  it(
    "respects num limit",
    async () => {
      const res: ReviewsResponse = await reviews({
        appId: LIVE_APP_ID,
        sort: constants.sort.NEWEST,
        lang: "en",
        country: "us",
        num: 2,
        paginate: false,
      });

      expect(res.data.length).toBeLessThanOrEqual(2);
    },
    30000,
  );
});
