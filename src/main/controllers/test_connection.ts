import { NextFunction, Request, Response } from "express";
import { Kafka } from "kafkajs";
import * as he from 'he';

export default {
    name: 'connector:test',
    handler: () => async (request: Request, response: Response, next: NextFunction) => {
        try {
            let { kafkaBrokers, topic } = request.body;
            if (typeof kafkaBrokers === 'string') kafkaBrokers = he.encode(kafkaBrokers);
            if (typeof topic === 'string') topic = he.encode(topic);
            const topicsList = await service.getTopics(kafkaBrokers);
            const topicExists = topicsList.includes(topic);
            if (!topicExists) throw new Error("Topic does not exist");
            const result = { connectionEstablished: true, topicExists: topicExists }
            response.status(200).send(result);
        } catch (error: any) {
            console.log(error?.message);
            next("Failed to establish connection to the client")
        }
    }
};

const service = {
    getTopics(bootstrap: any) {
        const kafka = new Kafka({
            clientId: 'test-kafka-connection',
            brokers: bootstrap.split(","),
        });
        const admin = kafka.admin();
        return admin.listTopics();
    }
};