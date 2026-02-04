import { NextFunction, Request, Response } from "express";
import * as he from "he";
import _ from "lodash";
import { fetchDataset, fetchDraftDataset } from "../services/dataset";

// Helper function to encode string values in an object recursively
const encodeObjectStrings = (obj: any): any => {
    if (typeof obj === 'string') {
        return he.encode(obj);
    } else if (Array.isArray(obj)) {
        return obj.map(encodeObjectStrings);
    } else if (obj !== null && typeof obj === 'object') {
        const encoded: any = {};
        for (const key in obj) {
            encoded[key] = encodeObjectStrings(obj[key]);
        }
        return encoded;
    }
    return obj;
};

export default {
    name: 'dataset:exists',
    handler: () => async (request: Request, response: Response, next: NextFunction) => {
        let { datasetId } = request.params;
        try {
            const liveDataset = await Promise.allSettled([fetchDataset({ datasetId })])
            if (liveDataset[0].status == 'fulfilled') {
                return response.status(200).json(encodeObjectStrings(liveDataset[0].value))
            }

            const draftDataset = await Promise.allSettled([fetchDraftDataset({ datasetId })])
            if (draftDataset[0].status == 'fulfilled') {
                return response.status(200).json(encodeObjectStrings(draftDataset[0].value))
            }

            if (draftDataset[0].status == 'rejected') {
                const errorData = _.get(draftDataset[0], ['reason', 'response', 'data']);
                return response.status(_.get(draftDataset[0], ['reason', 'status'])).json(encodeObjectStrings(errorData))
            }


        } catch (error) {
            next(error);
        }
    }
};
