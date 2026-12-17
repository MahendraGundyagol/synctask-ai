import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/synctask_ai',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  aiApiKey: (process.env.AI_API_KEY || '').trim(),
  aiModel: process.env.AI_MODEL || 'gemini-2.5-flash',
};
