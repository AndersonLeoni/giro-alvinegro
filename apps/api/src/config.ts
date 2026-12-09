import 'dotenv/config';
import { z } from 'zod';
import { emailSenderSchema } from './lib/email-sender.js';

const environmentSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(64),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  INGESTION_SCHEDULER: z.enum(['api', 'n8n']).default('api'),
  EDITORIAL_PIPELINE_INTERVAL_MINUTES: z.coerce.number().int().min(5).max(1440).default(30),
  EDITORIAL_PIPELINE_DAILY_LIMIT: z.coerce.number().int().min(1).max(100).default(3),
  GEMINI_API_KEY: z.preprocess((value) => typeof value === 'string' && value.trim() === '' ? undefined : value, z.string().trim().min(1).optional()),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.8-flash'),
  GEMINI_IMAGE_MODEL: z.string().trim().min(1).default('gemini-3.1-flash-image'),
  GEMINI_EMBEDDING_MODEL: z.string().trim().min(1).default('gemini-embedding-001'),
  ARTICLE_MEDIA_STORAGE_DIR: z.string().trim().min(1).default('/var/lib/giro/article-media'),
  RESEND_API_KEY: z.preprocess((value) => typeof value === 'string' && value.trim() === '' ? undefined : value, z.string().trim().min(1).optional()),
  NEWSLETTER_FROM_EMAIL: z.preprocess((value) => typeof value === 'string' && value.trim() === '' ? undefined : value, emailSenderSchema.optional()),
  SITE_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const parsed = environmentSchema.parse(process.env);
const corsOrigins = parsed.CORS_ORIGINS
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.some((origin) => origin === '*' || !/^https?:\/\//.test(origin))) {
  throw new Error('CORS_ORIGINS deve conter origens HTTP(S) explícitas; curingas não são permitidos.');
}

export const environment = { ...parsed, corsOrigins };
