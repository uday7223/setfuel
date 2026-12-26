import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 3001,
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET?.trim() || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
  /**
   * Base URL for exercise thumbnails & GIFs (relative paths stored in DB).
   * Override in production with your Cloudflare R2 / S3 CDN origin.
   */
  exerciseMediaBaseUrl: (
    process.env.EXERCISE_MEDIA_BASE_URL?.trim() ||
    'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main'
  ).replace(/\/+$/, ''),
};
