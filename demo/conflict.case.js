import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../tests/helper.js';

// Cố ý trái TC02 để minh họa hai test mâu thuẫn. Chỉ chạy trong bản tạm.
test('Test sai: hai lịch liền kề phải bị từ chối', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '10:00', '11:00')).status, 409);
});
