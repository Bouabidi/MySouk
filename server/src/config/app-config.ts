export type AppEnv = 'development' | 'test' | 'staging' | 'production';

export interface AppConfig {
  appEnv: AppEnv;
  isDeployed: boolean;
  jwtSecret: string;
  port: number;
  host: string;
}

const APP_ENVS: readonly AppEnv[] = ['development', 'test', 'staging', 'production'];
const JWT_SECRET_PATTERN = /^[0-9a-f]{64}$/i;

export class ConfigError extends Error {
  constructor(readonly problems: string[]) {
    super(`Invalid application configuration:\n- ${problems.join('\n- ')}`);
    this.name = 'ConfigError';
  }
}

export function isDeployedEnv(appEnv: AppEnv) {
  return appEnv === 'staging' || appEnv === 'production';
}

export function readAppEnv(env: NodeJS.ProcessEnv): AppEnv | undefined {
  return APP_ENVS.find((value) => value === env.APP_ENV);
}

function jwtSecretProblem(secret: string | undefined) {
  if (!secret) return 'JWT_SECRET is required.';
  if (!JWT_SECRET_PATTERN.test(secret)) {
    return 'JWT_SECRET must be exactly 64 hexadecimal characters (32 random bytes).';
  }
  if (new Set(secret.toLowerCase()).size < 8 || /^(.{1,32})\1+$/.test(secret)) {
    return 'JWT_SECRET is too repetitive; generate it with a cryptographic random generator.';
  }
  return undefined;
}

// Prisma 6 TLS options: sslmode=require with sslaccept=strict and a CA file (sslcert) verifies chain, hostname and expiry.
function databaseUrlProblem(raw: string | undefined, appEnv: AppEnv) {
  if (!raw) return 'DATABASE_URL is required.';
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return 'DATABASE_URL is not a valid connection URL.';
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') return 'DATABASE_URL must use the postgresql:// scheme.';
  if (!isDeployedEnv(appEnv)) return undefined;
  const params = url.searchParams;
  if (params.get('sslmode') !== 'require' || params.get('sslaccept') !== 'strict' || !params.get('sslcert')) {
    return 'DATABASE_URL must set sslmode=require, sslaccept=strict and sslcert=<CA file path> in staging and production.';
  }
  return undefined;
}

export function assertSeedAllowed(env: NodeJS.ProcessEnv) {
  const appEnv = readAppEnv(env);
  if (!appEnv || isDeployedEnv(appEnv) || env.NODE_ENV === 'production') {
    throw new ConfigError(['Sample data seeding is only allowed when APP_ENV is "development" or "test" (and NODE_ENV is not "production").']);
  }
}

export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const problems: string[] = [];
  const appEnv = readAppEnv(env);
  if (!appEnv) problems.push(`APP_ENV is required and must be one of: ${APP_ENVS.join(', ')}.`);

  if (appEnv) {
    const nodeEnv = env.NODE_ENV;
    if (isDeployedEnv(appEnv) && nodeEnv !== 'production') problems.push(`NODE_ENV must be "production" when APP_ENV is ${appEnv}.`);
    if (!isDeployedEnv(appEnv) && nodeEnv === 'production') problems.push(`NODE_ENV must not be "production" when APP_ENV is ${appEnv}.`);
    const dbProblem = databaseUrlProblem(env.DATABASE_URL, appEnv);
    if (dbProblem) problems.push(dbProblem);
  }

  const secretProblem = jwtSecretProblem(env.JWT_SECRET);
  if (secretProblem) problems.push(secretProblem);

  const port = Number(env.PORT || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push('PORT must be an integer between 1 and 65535.');

  if (problems.length > 0 || !appEnv) throw new ConfigError(problems);
  return {
    appEnv,
    isDeployed: isDeployedEnv(appEnv),
    jwtSecret: env.JWT_SECRET as string,
    port,
    host: env.HOST || '127.0.0.1',
  };
}
