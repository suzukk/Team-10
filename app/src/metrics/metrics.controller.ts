import { Controller, Get, Header } from '@nestjs/common';
import { metricsRegistry } from './metrics.js';

@Controller('metrics')
export class MetricsController {
  /** Prometheus энэ endpoint-ийг тогтмол хугацаанд (scrape) уншина. */
  @Get()
  @Header('Content-Type', metricsRegistry.contentType)
  async metrics(): Promise<string> {
    return metricsRegistry.metrics();
  }
}
