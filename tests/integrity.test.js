import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helper.js';

test('TC03: từ chối lịch chồng giờ phải giữ nguyên toàn bộ dữ liệu cũ', async (t) => {
  const app = await startApp(t);
  const date = '2030-01-16';
  const first = await app.book(date, '09:00', '10:00');
  assert.equal(first.status, 201);
  const before = await app.list();
  assert.deepEqual(before, [first.body]);

  const conflict = await app.book(date, '09:30', '10:30');
  assert.equal(conflict.status, 409);
  const after = await app.list();
  assert.deepEqual(after, before, 'Lịch cũ đã bị thay đổi sau khi API trả 409');
});
