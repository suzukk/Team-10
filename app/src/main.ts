import 'reflect-metadata';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { metricsMiddleware } from './metrics/metrics.js';

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Бүх хүсэлтийг (static файл, 404 зэрэг) хэмжихийн тулд хамгийн эхэнд холбоно.
  app.use(metricsMiddleware);
  app.useStaticAssets(publicDir);
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  new Logger('Bootstrap').log(`Зарын API ${String(port)} порт дээр ажиллаж байна`);
}

void bootstrap();
