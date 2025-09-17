// A simple re-implementation of Ramda's path function.
function path<T>(p: (string | number)[], obj: any): T | null {
    return p.reduce((xs, x) => (xs && xs[x] != null ? xs[x] : null), obj);
}

function extractDataWithServiceRequestId(parsedData: any, spec: any): any {
    const serviceRequestMapping = Object.keys(parsedData.serviceRequestData);
    const filteredDsRootPath = serviceRequestMapping.filter(serviceRequest => {
        const dsValues = parsedData.serviceRequestData[serviceRequest];
        return dsValues.id === spec.useServiceRequestId;
    });

    const formattedPath = (filteredDsRootPath.length)
        ? [filteredDsRootPath[0], ...spec.path]
        : spec.path;

    return path(formattedPath, parsedData);
}

/**
 * Map the MAPPINGS object, applying each field spec to the parsed data.
 */
export function extractor(mappings: Record<string, any>) {
    return function extractFields(parsedData: any): Record<string, any> {
        return Object.fromEntries(
            Object.entries(mappings).map(([key, spec]) => {
                if (Array.isArray(spec)) {
                    return [key, path(spec, parsedData)];
                }

                const input = (spec.useServiceRequestId)
                    ? extractDataWithServiceRequestId(parsedData, spec)
                    : path(spec.path, parsedData);

                return [key, spec.fun(input, parsedData)];
            })
        );
    };
}

/*
 * Extract the javascript objects returned by the AF_dataServiceRequests function
 * in the script tags of the app detail HTML.
 */
function parseServiceRequests(response: string): any {
    const scriptRegex = /; var AF_dataServiceRequests[\s\S]*?; var AF_initDataChunkQueue/g;
    const valueRegex = /{'ds:[\s\S]*}}/g;

    const matches = response.match(scriptRegex);
    if (!matches?.[0]) {
        return {};
    }

    const valueMatch = matches[0].match(valueRegex);
    if (!valueMatch?.[0]) {
        return {};
    }

    // Using new Function is a safer alternative to eval for parsing this non-standard object literal.
    try {
        const value = new Function(`return ${valueMatch[0]}`)();
        return value;
    } catch (e) {
        return {};
    }
}

/*
 * Extract the javascript objects returned by the AF_initDataCallback functions
 * in the script tags of the app detail HTML.
 */
export function parse(response: string): any {
    const scriptRegex = />AF_initDataCallback[\s\S]*?<\/script/g;
    const keyRegex = /(ds:.*?)'/;
    const valueRegex = /data:([\s\S]*?), sideChannel: {}}\);<\//;

    const matches = response.match(scriptRegex);

    if (!matches) {
        return {};
    }

    const parsedData = matches.reduce((accum, data) => {
        const keyMatch = data.match(keyRegex);
        const valueMatch = data.match(valueRegex);

        if (keyMatch?.[1] && valueMatch?.[1]) {
            const key = keyMatch[1];
            try {
                const value = JSON.parse(valueMatch[1]);
                accum[key] = value;
            } catch (e) {
                // Ignore parsing errors
            }
        }
        return accum;
    }, {} as Record<string, any>);

    return {
        ...parsedData,
        serviceRequestData: parseServiceRequests(response)
    };
}
