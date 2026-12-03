import type { NextFunction, Request, Response } from 'express';
import { collectDefaultMetrics, Counter, Histogram, Registry } from 'prom-client';

/** Апп-ын бүх metric энэ registry-д бүртгэгдэнэ (default global registry-г ашиглахгүй). */
export const metricsRegistry = new Registry();

collectDefaultMetrics({ register: metricsRegistry });

/** HTTP хүсэлтийн тоо — method, route, status-аар. */
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'HTTP хүсэлтийн нийт тоо',
  labelNames: ['method', 'route', 'status'] as const,
  registers: [metricsRegistry],
});

/** HTTP хариу өгөх хугацаа (секунд) — percentile тооцоход histogram ашиглана. */
export const httpRequestDurationSeconds = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP хүсэлтэд хариу өгөх хугацаа, секундээр',
  labelNames: ['method', 'route', 'status'] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [metricsRegistry],
});

/**
 * Route-ийн загварыг (жишээ нь `/listings/:id`) label болгоно, бодит URL-ыг биш.
 * Бодит URL-ыг ашиглавал `/listings/1`, `/listings/2`… бүр тусдаа цуврал болж
 * Prometheus-ийн санах ой хэт өснө (high cardinality).
 */
export function routeLabel(req: Request, status: number): string {
  const route = (req as { route?: { path?: unknown } }).route;
  if (typeof route?.path === 'string') {
    const base = typeof req.baseUrl === 'string' ? req.baseUrl : '';
    return `${base}${route.path}`;
  }
  return status === 404 ? 'not_found' : 'static';
}

/** Хүсэлт бүрийн тоо, хугацааг бүртгэдэг Express middleware. `/metrics`-ийг өөрийг нь тоолохгүй. */
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.path === '/metrics') {
    next();
    return;
  }
  const stopTimer = httpRequestDurationSeconds.startTimer();
  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: routeLabel(req, res.statusCode),
      status: String(res.statusCode),
    };
    httpRequestsTotal.inc(labels);
    stopTimer(labels);
  });
  next();
}
