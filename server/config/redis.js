const { createClient } = require('redis');

// Fallback to true if we hit a redis connection error so we don't crash
// and gracefully fallback to 1.0x surge
let isRedisAvailable = false;
let redisClient = null;

const createRawRedisClient = () => {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    return createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 5) {
            console.warn('Redis reconnection failed after 5 attempts. Operating without Redis...');
            return new Error('Redis max retries reached');
          }
          return Math.min(retries * 1000, 3000);
        }
      }
    });
};

const connectRedis = async () => {
  try {
    redisClient = createRawRedisClient();

    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err.message);
      isRedisAvailable = false;
    });

    redisClient.on('ready', () => {
      console.log('✅ Connected to Redis successfully');
      isRedisAvailable = true;
    });

    await redisClient.connect();
  } catch (err) {
    console.error('Failed to initialize Redis:', err.message);
    console.warn('⚠️ Dynamic Surge Engine will gracefully fallback to 1.0x multiplier.');
    isRedisAvailable = false;
  }
};

const getRedisClient = () => redisClient;
const checkRedisAvailable = () => isRedisAvailable;

module.exports = {
  createRawRedisClient,
  connectRedis,
  getRedisClient,
  checkRedisAvailable,
};
