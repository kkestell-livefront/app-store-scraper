type Sort = 0 | 1 | 2 | 3 | 4;

export const BASE_URL = "https://play.google.com";

export const constants = {
  sort: {
    NEWEST: 0 as Sort,
    RATING: 1 as Sort,
    HELPFULNESS: 2 as Sort,
    RELEVANCE: 3 as Sort,
    HELPFUL: 2 as Sort,
  },
} as const;

export interface Review {
  id: string;
  userName: string;
  userImage?: string | null;
  date: string | null;
  score: number;
  scoreText: string;
  url: string;
  title: string | null;
  text: string;
  replyDate: string | null;
  replyText: string | null;
  version: string | null;
  thumbsUp: number;
  criterias: { criteria: string; rating: number | null }[];
}

export interface ReviewsOptions {
  appId: string;               // applicationId (e.g., com.app.bundle)
  sort?: Sort;                 // constants.sort.*
  lang?: string;               // default "en"
  country?: string;            // default "us"
  num?: number;                // max total to return (default 150)
  paginate?: boolean;          // if false, auto-fetch until num or token exhaustion
  nextPaginationToken?: string | null; // start from token
  requestOptions?: RequestInit;
  throttle?: number;           // ms delay between page requests
}

export interface ReviewsResponse {
  data: Review[];
  nextPaginationToken: string | null;
}

const REQUEST_TYPE = {
  initial: "initial",
  paginated: "paginated",
} as const;

type RequestType = typeof REQUEST_TYPE[keyof typeof REQUEST_TYPE];

export async function reviews(opts: ReviewsOptions): Promise<ReviewsResponse> {
  validate(opts);
  const full: Required<Omit<ReviewsOptions,
    "nextPaginationToken" | "requestOptions" | "throttle">> & Pick<ReviewsOptions, "nextPaginationToken" | "requestOptions" | "throttle"> = {
    sort: constants.sort.NEWEST,
    lang: "en",
    country: "us",
    num: 150,
    paginate: false,
    nextPaginationToken: null,
    requestOptions: undefined,
    throttle: 0,
    ...opts,
  };

  return processReviews(full);
}

function validate(opts: Partial<ReviewsOptions>) {
  if (!opts || !opts.appId) throw new Error("appId missing");
  if (
    typeof opts.sort !== "undefined" &&
    !Object.values(constants.sort).includes(opts.sort as Sort)
  ) {
    throw new Error(`Invalid sort ${opts.sort}`);
  }
}

function formatReviewsResponse({
  reviews,
  num,
  token = null,
}: {
  reviews: Review[];
  num: number;
  token?: string | null;
}): ReviewsResponse {
  return {
    data: reviews.length >= num ? reviews.slice(0, num) : reviews,
    nextPaginationToken: token ?? null,
  };
}

function getBodyForRequests({
  appId,
  sort,
  numberOfReviewsPerRequest = 150,
  withToken = "%token%",
  requestType = REQUEST_TYPE.initial,
}: {
  appId: string;
  sort: Sort;
  numberOfReviewsPerRequest?: number;
  withToken?: string;
  requestType?: RequestType;
}): string {
  const initial = `f.req=%5B%5B%5B%22UsvDTd%22%2C%22%5Bnull%2Cnull%2C%5B2%2C${sort}%2C%5B${numberOfReviewsPerRequest}%2Cnull%2Cnull%5D%2Cnull%2C%5B%5D%5D%2C%5B%5C%22${appId}%5C%22%2C7%5D%5D%22%2Cnull%2C%22generic%22%5D%5D%5D`;
  const paginated = `f.req=%5B%5B%5B%22UsvDTd%22%2C%22%5Bnull%2Cnull%2C%5B2%2C${sort}%2C%5B${numberOfReviewsPerRequest}%2Cnull%2C%5C%22${withToken}%5C%22%5D%2Cnull%2C%5B%5D%5D%2C%5B%5C%22${appId}%5C%22%2C7%5D%5D%22%2Cnull%2C%22generic%22%5D%5D%5D`;
  return requestType === REQUEST_TYPE.initial ? initial : paginated;
}

const REQUEST_MAPPINGS = {
  reviews: [0],
  token: [1, 1],
};

async function processReviewsAndGetNextPage(
  htmlOrData: string | any,
  opts: Required<ReviewsOptions>,
  savedReviews: Review[],
): Promise<ReviewsResponse> {
  const processOpts = { ...opts, requestType: REQUEST_TYPE.paginated as RequestType };
  const { appId, paginate, num } = processOpts;
  const parsed = typeof htmlOrData === "string" ? parseScriptData(htmlOrData) : htmlOrData;

  if (!parsed || parsed.length === 0) {
    return formatReviewsResponse({ reviews: savedReviews, token: null, num });
  }

  const root = getPath(parsed, REQUEST_MAPPINGS.reviews);
  const token = getPath<string | null>(parsed, REQUEST_MAPPINGS.token) ?? null;
  const extracted = extract(root, appId);
  const acc = [...savedReviews, ...extracted];

  if (!paginate && token && acc.length < num) {
    return makeReviewsRequest(processOpts, acc, token);
  }
  return formatReviewsResponse({ reviews: acc, token, num });
}

async function makeReviewsRequest(
  opts: Required<ReviewsOptions> & { requestType?: RequestType },
  savedReviews: Review[],
  nextToken: string,
): Promise<ReviewsResponse> {
  const {
    appId,
    sort,
    requestType = REQUEST_TYPE.initial,
    lang,
    country,
    requestOptions,
    throttle = 0,
    num,
  } = opts;

  const body = getBodyForRequests({
    appId,
    sort: sort as Sort,
    withToken: nextToken,
    requestType,
  });

  // RPC endpoint; query params include hl/gl
  const url = `${BASE_URL}/_/PlayStoreUi/data/batchexecute?rpcids=qnKhOb&hl=${encodeURIComponent(
    lang,
  )}&gl=${encodeURIComponent(country)}&authuser=&soc-app=121&soc-platform=1&soc-device=1`;

  const res = await fetch(url, {
    method: "POST",
    body,
    redirect: "follow",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    ...(requestOptions || {}),
  });

  if (!res.ok) {
    throw new Error(`Bad response ${res.status} ${res.statusText}`);
  }

  const html = await res.text();

  // Response starts with )]}'
  const start = html.indexOf("\n");
  const payload = start >= 0 ? html.slice(start + 1) : html;
  const input = JSON.parse(payload)[0][2]; // first item payload
  const data = input ? JSON.parse(input) : null;

  if (throttle > 0) await new Promise((r) => setTimeout(r, throttle));

  if (data === null) {
    return formatReviewsResponse({ reviews: savedReviews, token: null, num });
  }
  return processReviewsAndGetNextPage(data, opts, savedReviews);
}

function processReviews(opts: Required<ReviewsOptions>): Promise<ReviewsResponse> {
  const requestType: RequestType = !opts.nextPaginationToken ? REQUEST_TYPE.initial : REQUEST_TYPE.paginated;
  const token = opts.nextPaginationToken || "%token%";
  return makeReviewsRequest({ ...opts, requestType }, [], token);
}

function getReviewsMappings(appId: string) {
  return {
    id: [0],
    userName: [1, 0],
    userImage: [1, 1, 3, 2],
    date: { path: [5], fun: generateDate },
    score: [2],
    scoreText: { path: [2], fun: (s: number) => String(s) },
    url: { path: [0], fun: (reviewId: string) => `${BASE_URL}/store/apps/details?id=${appId}&reviewId=${reviewId}` },
    title: { path: [0], fun: () => null as string | null },
    text: [4],
    replyDate: { path: [7, 2], fun: generateDate },
    replyText: { path: [7, 1], fun: (t: string | null) => t || null },
    version: { path: [10], fun: (v: string | null) => v || null },
    thumbsUp: [6],
    criterias: { path: [12, 0], fun: (cs: any[] = []) => cs.map(buildCriteria) },
  } as const;
}

const buildCriteria = (c: any) => ({
  criteria: c?.[0],
  rating: c?.[1] ? c[1][0] : null,
});

function generateDate(arr: any): string | null {
  if (!arr) return null;
  const msTail = String(arr[1] || "000");
  const millis = `${arr[0]}${msTail.substring(0, 3)}`;
  return new Date(Number(millis)).toJSON();
}

function parseScriptData(html: string): any[] {
  // Accept already-parsed arrays
  try {
    const trimmed = html.trim();
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      return JSON.parse(trimmed);
    }
  } catch {
    /* ignore */
  }

  // batchexecute responses: )]}'\n[ ... ]
  const nl = html.indexOf("\n");
  const body = nl >= 0 ? html.slice(nl + 1) : html;
  try {
    const first = JSON.parse(body);
    const inner = first?.[0]?.[2];
    if (!inner) return [];
    return JSON.parse(inner);
  } catch {
    return [];
  }
}

function getPath<T = any>(obj: any, path: (string | number)[]): T | undefined {
  let cur: any = obj;
  for (const key of path) {
    if (cur == null) return undefined;
    cur = cur[key as any];
  }
  return cur as T;
}

function extract(root: any, appId: string): Review[] {
  if (!Array.isArray(root)) return [];
  const M = getReviewsMappings(appId);
  return root.map((node: any) => {
    const out: Partial<Review> = {};
    out.id = getPath(node, M.id) as any;
    out.userName = getPath(node, M.userName) as any;
    out.userImage = getPath(node, M.userImage) as any;
    out.date = M.date.fun(getPath(node, M.date.path as any) as any);
    const score = getPath<number>(node, M.score as any) ?? 0;
    out.score = score;
    out.scoreText = (M.scoreText.fun as any)(score);
    out.url = (M.url.fun as any)(getPath(node, M.url.path as any));
    out.title = (M.title.fun as any)();
    out.text = getPath(node, M.text as any) ?? "";
    out.replyDate = M.replyDate.fun(getPath(node, M.replyDate.path as any));
    out.replyText = (M.replyText.fun as any)(getPath(node, M.replyText.path as any));
    out.version = (M.version.fun as any)(getPath(node, M.version.path as any));
    out.thumbsUp = getPath(node, M.thumbsUp as any) ?? 0;
    out.criterias = (M.criterias.fun as any)(getPath(node, M.criterias.path as any));
    return out as Review;
  });
}

export default reviews;
