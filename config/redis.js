import { createClient } from "redis";
import { ENV } from "./constants.js";
import { logger } from "../utils/logger/logger.js";

export const redisClient = createClient({
  socket: {
    host: ENV.REDIS.REDIS_HOST,
    port: ENV.REDIS.REDIS_PORT,
  },
});

redisClient.on("connect", () => {
  logger.info("Redis connected successfully");
});

redisClient.on("error", (err) => {
  logger.error(`Redis Error: ${err.message}`);
});

await redisClient.connect();

export const setCache = async (key, value, ttl = 3600) => {
  await redisClient.set(key, JSON.stringify(value), { EX: ttl });
};

export const getCache = async (key) => {
  const data = await redisClient.get(key);
  return data ? JSON.parse(data) : null;
};

export const deleteCache = async (key) => {
  await redisClient.del(key);
};

export const flushCache = async () => {
  await redisClient.flushall();
};
