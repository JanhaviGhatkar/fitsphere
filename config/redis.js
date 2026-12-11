import { createClient } from "redis";
import { ENV } from "./constants.js";
import { logger } from "../utils/logger/logger.js";

// Lazy connection: importing this file no longer crashes the app when Redis
// is not running. Call connectRedis() from server.js once Redis is needed.
export const redisClient = createClient({
  socket: {
    host: ENV.REDIS.REDIS_HOST,
    port: Number(ENV.REDIS.REDIS_PORT) || 6379,
  },
});

redisClient.on("connect", () => logger.info("Redis connected successfully"));
redisClient.on("error", (err) => logger.error(`Redis Error: ${err.message}`));

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

export const setCache = async (key, value, ttl = 3600) => {
  if (!redisClient.isReady) return;
  await redisClient.set(key, JSON.stringify(value), { EX: ttl });
};

export const getCache = async (key) => {
  if (!redisClient.isReady) return null;
  const data = await redisClient.get(key);
  return data ? JSON.parse(data) : null;
};

export const deleteCache = async (key) => {
  if (!redisClient.isReady) return;
  await redisClient.del(key);
};

export const flushCache = async () => {
  if (!redisClient.isReady) return;
  await redisClient.flushAll();
};
