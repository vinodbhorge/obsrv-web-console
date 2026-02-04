import * as he from 'he';

/**
 * Recursively encodes all string values in an object to prevent XSS attacks
 * @param obj - The object to encode (can be string, array, or object)
 * @returns The object with all string values HTML entity encoded
 */
export const encodeObjectStrings = <T>(obj: T): T => {
    if (typeof obj === 'string') {
        return he.encode(obj) as T;
    } else if (Array.isArray(obj)) {
        return obj.map(encodeObjectStrings) as T;
    } else if (obj !== null && typeof obj === 'object') {
        const encoded: Record<string, unknown> = {};
        for (const key in obj) {
            if (Object.hasOwn(obj, key)) {
                encoded[key] = encodeObjectStrings(obj[key]);
            }
        }
        return encoded as T;
    }
    return obj;
};
