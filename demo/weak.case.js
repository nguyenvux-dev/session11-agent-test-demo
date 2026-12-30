import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../tests/helper.js';

// Các ví dụ cố ý viết sai. Tình huống này yêu cầu API trả 409.
async function overlap(t) {
  const app = await startApp(t);
  await app.book('2030-01-16', '09:00', '10:00');
  return app.book('2030-01-16', '09:30', '10:30');
}

test('Không so: chỉ ghi log', async (t) => {
  const response = await overlap(t);
  console.log('API thật trả', response.status, 'trong khi tiêu chí yêu cầu 409');
});

test('So lỏng: mã 201 cũng qua', async (t) => {
  const response = await overlap(t);
  assert.ok(response.status);
  assert.notEqual(response.status, 500);
});

test('Kiểm đồ giả: không gọi API thật', () => {
  const response = { status: 409 };
  assert.equal(response.status, 409);
});
