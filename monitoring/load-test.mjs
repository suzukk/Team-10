// Хиймэл ачаалал: апп руу тасралтгүй хүсэлт илгээнэ. Dashboard, alert-ийг шалгахад ашиглана.
//   node monitoring/load-test.mjs              # 120 секунд, секундэд ~20 хүсэлт
//   node monitoring/load-test.mjs 60 40        # 60 секунд, секундэд ~40 хүсэлт

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const durationSeconds = Number(process.argv[2] ?? 120);
const requestsPerSecond = Number(process.argv[3] ?? 20);

// Бодит хэрэглээг дуурайлгана: ихэнх нь зар хайх, заримдаа алдаатай хүсэлт.
const paths = [
  '/listings',
  '/listings?type=rent',
  '/listings?district=Баянзүрх&maxPrice=2000000',
  '/listings?type=sale&minPrice=100000000',
  '/listings/1',
  '/listings/4',
  '/listings/8', // идэвхгүй зар → 404
  '/listings/999', // байхгүй зар → 404
  '/listings?minPrice=abc', // буруу шүүлтүүр → 400
  '/health',
  '/',
];

const counts = new Map();
let sent = 0;
const endAt = Date.now() + durationSeconds * 1000;

console.log(`${BASE_URL} руу ${durationSeconds} секунд, секундэд ~${requestsPerSecond} хүсэлт илгээж байна...`);

const timer = setInterval(() => {
  if (Date.now() >= endAt) {
    clearInterval(timer);
    console.log(`\nДууслаа. Нийт ${sent} хүсэлт:`);
    for (const [status, n] of [...counts].sort()) console.log(`  ${status}: ${n}`);
    return;
  }
  const path = paths[Math.floor(Math.random() * paths.length)];
  sent += 1;
  fetch(BASE_URL + encodeURI(path))
    .then((res) => counts.set(res.status, (counts.get(res.status) ?? 0) + 1))
    .catch(() => counts.set('error', (counts.get('error') ?? 0) + 1));
  if (sent % (requestsPerSecond * 10) === 0) process.stdout.write(`  ${sent} хүсэлт илгээгдлээ\n`);
}, 1000 / requestsPerSecond);
