# Лаб 13 — Prometheus, Grafana ашиглан хяналтын самбар байгуулах

Branch: `lab13-monitoring`

## Юу хийсэн

1. **Metrics endpoint** — апп-д `prom-client` ашиглан `GET /metrics` нэмсэн
   ([app/src/metrics/](../../app/src/metrics/)):
   - `http_requests_total` (counter) — хүсэлтийн тоо, `method`, `route`, `status`-аар
   - `http_request_duration_seconds` (histogram) — хариу өгөх хугацаа
   - Node.js-ийн үндсэн metric-ууд (санах ой, CPU, event loop lag гэх мэт)
   - Route-ийг бодит URL (`/listings/1`) биш загвараар (`/listings/:id`) тэмдэглэдэг.
     Ингэснээр id бүр тусдаа цуврал болж Prometheus-ийн санах ой хэт өсөхөөс
     (high cardinality) сэргийлнэ.
2. **[docker-compose.yml](../../docker-compose.yml)** — апп, Prometheus, Grafana-г
   нэг командаар асаана.
3. **[prometheus.yml](../../monitoring/prometheus/prometheus.yml)** — апп-ын
   `/metrics`-ийг 5 секунд тутам уншдаг scrape target.
4. **Grafana** — data source ба dashboard-ыг файлаар автоматаар үүсгэдэг
   (provisioning), тиймээс `docker compose up` хийхэд бэлэн болно:
   [datasource](../../monitoring/grafana/provisioning/datasources/prometheus.yml),
   [dashboard JSON](../../monitoring/grafana/dashboards/realestate-api.json).
5. **Alert** — [alert-rules.yml](../../monitoring/prometheus/alert-rules.yml):
   - `HighRequestRate`: секундэд 5-аас олон хүсэлт 30 секунд үргэлжилбэл (warning)
   - `ApiDown`: апп-аас metrics уншиж чадахгүй бол (critical)
6. **Хиймэл ачаалал** — [load-test.mjs](../../monitoring/load-test.mjs): секундэд
   ~20 хүсэлт, ихэнх нь зар хайх, заримдаа 404, 400 алдаатай хүсэлт.
7. Metrics-ийн 3 unit тест нэмсэн ([metrics.spec.ts](../../app/src/metrics/metrics.spec.ts)).

## Dashboard (8 panel)

| Panel | PromQL |
|---|---|
| Нийт хүсэлт | `sum(increase(http_requests_total[$__range]))` |
| Апп-ын төлөв | `up{job="realestate-api"}` |
| Хариуны хугацаа p95 | `histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[1m])))` |
| Санах ой | `process_resident_memory_bytes` |
| Хүсэлтийн тоо (req/s), route-оор | `sum by (route) (rate(http_requests_total[1m]))` |
| Хариуны хугацаа p50 / p95 / p99 | `histogram_quantile(...)` гурван утгаар |
| Алдаатай хариу (4xx / 5xx) | `sum by (status) (rate(http_requests_total{status=~"4..\|5.."}[1m]))` |
| Event loop lag | `nodejs_eventloop_lag_p99_seconds` |

## Ашигласан командууд

```powershell
cd d:\Team-10
docker compose up -d --build
docker compose ps

# Prometheus тохиргоог шалгах
docker compose exec prometheus promtool check config /etc/prometheus/prometheus.yml

# Апп-ын metrics-ийг шууд харах
curl http://localhost:3000/metrics

# Хиймэл ачаалал (3 минут)
node monitoring/load-test.mjs 180

# Унтраах
docker compose down
```

| Хаяг | Юу |
|---|---|
| http://localhost:3000 | Апп |
| http://localhost:3000/metrics | Апп-ын metrics |
| http://localhost:9090/targets | Prometheus scrape target-ууд |
| http://localhost:9090/alerts | Alert дүрмүүд |
| http://localhost:3001 | Grafana (admin / admin — зөвхөн локал лабын орчинд) |

## Үр дүн

- Prometheus хоёр target-ийг (`realestate-api`, `prometheus`) **UP** гэж уншиж байна.
- Ачаалал асаахад "Хүсэлтийн тоо" график 0-ээс огцом өсөж, 3 минутын дотор 343+
  хүсэлт бүртгэгдсэн. Хариуны хугацаа p95 ойролцоогоор 6–9 мс, 404/400 алдаатай
  хүсэлт тусдаа графикт харагдсан.
- Хүсэлтийн хурд секундэд 17 болж босго (5)-оос хэтэрч 30 секунд үргэлжлэхэд
  `HighRequestRate` эхлээд PENDING, дараа нь **FIRING** болсон. Ачаалал зогсоход
  өөрөө inactive болж буцсан.

## Хүлээлгэж өгөх зүйл

| Файл | Тайлбар |
|---|---|
| [docker-compose.yml](../../docker-compose.yml) | Апп + Prometheus + Grafana |
| [monitoring/](../../monitoring/) | Prometheus, alert, Grafana-ийн тохиргоо, ачааллын скрипт |
| [01-prometheus-targets.png](01-prometheus-targets.png) | Prometheus target-ууд UP |
| [02-grafana-dashboard.png](02-grafana-dashboard.png) | Ачааллын үеийн Grafana dashboard |
| [03-alert-firing.png](03-alert-firing.png) | `HighRequestRate` alert FIRING |

## Тайланд оруулах тайлбар

Манай зарын API-д `prom-client` ашиглан `/metrics` endpoint нэмж, HTTP хүсэлтийн
тоо болон хариу өгөх хугацааг method, route, status-аар цуглуулсан. Апп, Prometheus,
Grafana-г `docker-compose.yml`-ээр нэг дор ажиллуулж, Prometheus апп-ын
`/metrics`-ийг 5 секунд тутам уншдаг болгосон. Grafana-д Prometheus data source
болон 8 panel-тай dashboard-ыг (хүсэлтийн хурд, хариуны хугацаа p50/p95/p99, алдаатай
хариу, санах ой зэрэг) файлаар автоматаар үүсгэсэн. Хиймэл ачаалал үүсгэхэд
графикууд real-time өсөж, секундэд 5-аас олон хүсэлт 30 секунд үргэлжилбэл
дохиолол өгөх `HighRequestRate` alert FIRING төлөвт шилжсэн. Ингэснээр системийн
ачаалал, гүйцэтгэл, алдааг бодит цаг хугацаанд хянаж, асуудлыг хэрэглэгч мэдэгдэхээс
өмнө илрүүлэх боломж бүрдсэн.
