import { config } from 'dotenv';
import { readAppEnv } from './app-config';

// Local .env files are a development convenience only; staging, production and tests receive their environment explicitly.
const appEnv = readAppEnv(process.env);
if (appEnv === 'development' || (!process.env.APP_ENV && process.env.NODE_ENV !== 'production')) {
  config({ quiet: true });
}
