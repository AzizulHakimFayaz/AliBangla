import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  PUBLIC_BACKEND_URL: z.string().url().default('http://localhost:4000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  UPLOAD_CORS_ORIGINS: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1).default('mysql://root:@127.0.0.1:3306/alibangla'),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev-only-jwt-access-secret-change-in-production'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev-only-jwt-refresh-secret-change-in-production'),
  FILE_SIGNING_SECRET: z.string().min(16).default('dev-only-file-signing-secret-change-in-production'),
  BFF_SHARED_SECRET: z.string().min(16).default('dev-only-bff-shared-secret-change-in-production'),
  ADMIN_EMAIL: z.string().email().default('admin@alibangla.com'),
  ADMIN_PASSWORD: z.string().min(8).default('ChangeMe123!'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_IMAGE_MB: z.coerce.number().positive().default(5),
  MAX_DOC_MB: z.coerce.number().positive().default(10),
  MAX_VIDEO_MB: z.coerce.number().positive().default(90),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().default('AliBangla <notifications@alibangla.com>'),
  META_APP_ID: z.string().optional().default(''),
  META_APP_SECRET: z.string().optional().default(''),
  META_OAUTH_REDIRECT_URI: z
    .string()
    .url()
    .default('http://localhost:4000/api/facebook/callback'),
  META_TOKEN_ENCRYPTION_KEY: z
    .string()
    .min(16)
    .default('dev-only-meta-token-encryption-key-change-in-production'),
});

export const env = envSchema.parse(process.env);
export const uploadCorsOrigins = env.UPLOAD_CORS_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
