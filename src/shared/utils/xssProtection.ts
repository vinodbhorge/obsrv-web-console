import * as he from 'he';

/**
 * Recursively encodes all string values in an object to prevent XSS attacks
 * @param obj - The object to encode (can be string, array, or object)
 * @returns The object with all string values HTML entity encoded
 */
export const encodeObjectStrings = (obj: any): any => {
    if (typeof obj === 'string') {
        return he.encode(obj);
    } else if (Array.isArray(obj)) {
        return obj.map(encodeObjectStrings);
    } else if (obj !== null && typeof obj === 'object') {
        const encoded: Record<string, any> = {};
        for (const key in obj) {
            encoded[key] = encodeObjectStrings(obj[key]);
        }
        return encoded;
    }
    return obj;
};
