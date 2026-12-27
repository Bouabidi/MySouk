import './config/bootstrap-env';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import express from 'express';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { ConfigError, loadAppConfig } from './config/app-config';
import { RoleCheckError } from './database/role-guard';

async function bootstrap() {
  const config = loadAppConfig();
  const app = await NestFactory.create(AppModule);
  const instance = app.getHttpAdapter().getInstance();
  instance.use('/images', express.static(join(process.cwd(), 'dist', 'images')));
  instance.use(express.static(join(process.cwd(), 'dist')));
  instance.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.enableCors({ origin: true, credentials: true });
  await app.listen(config.port, config.host);
  console.log(`[MySouk API] Listening on http://${config.host}:${config.port} (${config.appEnv})`);
}

bootstrap().catch((error) => {
  console.error(error instanceof ConfigError || error instanceof RoleCheckError ? error.message : 'Startup failed. Check the application configuration and database connectivity.');
  process.exit(1);
});
