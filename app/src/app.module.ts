import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { ListingsController } from './listings/listings.controller.js';
import { ListingsRepository } from './listings/listings.repository.js';
import { ListingsService } from './listings/listings.service.js';
import { MetricsController } from './metrics/metrics.controller.js';

@Module({
  controllers: [HealthController, ListingsController, MetricsController],
  providers: [ListingsService, ListingsRepository],
})
export class AppModule {}
