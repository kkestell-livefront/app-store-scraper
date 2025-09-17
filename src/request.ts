type RequestOptions = RequestInit;

async function doRequest(
    url: string,
    options?: RequestOptions,
    retries = 3,
    initialDelay = 1000
): Promise<string> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < retries; attempt++) {
        try {
            const response = await fetch(url, { method: 'GET', ...options });

            if (!response.ok) {
                throw new Error(`Request failed with status ${response.status}`);
            }
            return response.text();
        } catch (error) {
            lastError = error as Error;
            if (attempt < retries - 1) {
                const delay = initialDelay * Math.pow(2, attempt);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    throw lastError;
}

export {
    doRequest
};

export type {
    RequestOptions
};
