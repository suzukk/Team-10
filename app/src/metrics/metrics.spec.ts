import { EventEmitter } from 'node:events';
import { describe, expect, it, jest } from '@jest/globals';
import type { Request, Response } from 'express';
import { httpRequestsTotal, metricsMiddleware, metricsRegistry, routeLabel } from './metrics.js';

/** Express-ийн Response-ийн оронд `finish` event илгээж чаддаг энгийн объект. */
function fakeResponse(statusCode: number): Response & EventEmitter {
  return Object.assign(new EventEmitter(), { statusCode }) as unknown as Response & EventEmitter;
}

describe('metrics', () => {
  it('route-ийн загварыг label болгоно, бодит id-г биш', () => {
    // Arrange
    const req = { baseUrl: '/listings', route: { path: '/:id' } } as unknown as Request;

    // Act
    const label = routeLabel(req, 200);

    // Assert
    expect(label).toBe('/listings/:id');
  });

  it('route олдоогүй 404 хүсэлтийг not_found гэж нэг label-д нэгтгэнэ', () => {
    // Arrange
    const req = { baseUrl: '' } as unknown as Request;

    // Act
    const label = routeLabel(req, 404);

    // Assert
    expect(label).toBe('not_found');
  });

  it('хүсэлт дуусахад http_requests_total-ийг нэгээр нэмэгдүүлнэ', async () => {
    // Arrange
    httpRequestsTotal.reset();
    const req = { method: 'GET', path: '/listings', baseUrl: '/listings', route: { path: '/' } } as unknown as Request;
    const res = fakeResponse(200);
    const next = jest.fn<() => void>();

    // Act
    metricsMiddleware(req, res, next);
    res.emit('finish');

    // Assert
    expect(next).toHaveBeenCalledTimes(1);
    const output = await metricsRegistry.getSingleMetricAsString('http_requests_total');
    expect(output).toContain('http_requests_total{method="GET",route="/listings/",status="200"} 1');
  });
});
