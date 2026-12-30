import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'aidd-session11-'));
const app = join(work, 'src/app.js');
const original = readFileSync(join(root, 'src/app.js'), 'utf8');
const base = 'tests/booking.test.js';
const full = [base, 'tests/integrity.test.js'];
const interactive = process.argv.includes('--pause') && process.stdin.isTTY;
const input = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null;

const useColor = process.argv.includes('--color') || (!process.env.NO_COLOR && process.env.FORCE_COLOR !== '0' &&
    (process.stdout.isTTY || process.env.FORCE_COLOR));
const paint = (code, text) => useColor ? '\x1b[' + code + 'm' + text + '\x1b[0m' : text;
const green = text => paint('1;92', text);
const red = text => paint('1;91', text);
const yellow = text => paint('1;93', text);
const cyan = text => paint('1;96', text);
const violet = text => paint('1;95', text);

async function ask(question) {
  const main = /^\d\./.test(question);
  if (main) console.log('\n' + violet('─'.repeat(54)));
  console.log(cyan((main ? '◆ ' : '\n  ↳ ') + question));
  if (input) await input.question(yellow('  [Enter] ') + 'Xem kết quả ');
}

function inject(from, to) {
  if (original.split(from).length !== 2) throw Error('Không tìm thấy đúng một đoạn cần thay: ' + from);
  // Luôn bắt đầu từ bản sạch để hai lỗi không ảnh hưởng lẫn nhau.
  writeFileSync(app, original.replace(from, to));
  console.log(red('  − ') + from);
  for (const line of to.split('\n')) console.log(green('  + ') + line.trim());
}

function check(label, files, total, expectedFailure = null, missed = false) {
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], {
    cwd: work, encoding: 'utf8', timeout: 15000,
  });
  if (result.error) throw result.error;
  const log = result.stdout.replace(/\r\n/g, '\n').replace(/\x1b\[[0-9;]*m/g, '');
  const failures = expectedFailure ? 1 : 0;
  const passed = total - failures;
  const failedName = log.match(/^not ok \d+ - (.+)$/m)?.[1];
  if (result.status !== failures || !log.includes('# pass ' + passed + '\n') ||
      !log.includes('# fail ' + failures + '\n') || !log.includes('# tests ' + total + '\n') ||
      (expectedFailure && (!failedName?.includes(expectedFailure.name) ||
       !log.includes(expectedFailure.reason)))) {
    throw Error('Kết quả ngoài dự kiến: ' + label + '\n' + log + result.stderr);
  }
  const count = passed + '/' + total + ' qua';
  console.log('  ' + (failures ? red('✗ ' + count) : green('✓ ' + count)) +
    (missed ? yellow('  ⚠ BỎ LỌT LỖI') : '') + '  ' + label);
  for (const match of log.matchAll(/^ok \d+ - (.+)$/gm)) {
    console.log('    ' + green('✓ ') + match[1]);
  }
  for (const line of log.split('\n')) {
    if (/^# API thật|^not ok|201 !== 409|Lịch cũ đã bị thay đổi|[+-].*start:/.test(line)) {
      const detail = line.trim();
      if (detail.startsWith('not ok')) console.log('    ' + red(detail.replace(/^not ok \d+ - /, '✗ ')));
      else if (detail.startsWith('+')) console.log('      ' + red('Thực tế   ' + detail.slice(1).trim()));
      else if (detail.startsWith('-')) console.log('      ' + green('Mong đợi  ' + detail.slice(1).trim()));
      else console.log('      ' + yellow(detail.replace(/^# /, '')));
    }
  }
}

try {
  for (const part of ['package.json', 'src', 'tests', 'demo']) {
    cpSync(join(root, part), join(work, part), { recursive: true });
  }
  console.log('\n' + violet('  SESSION 11  ') + cyan('LỖI TEST CỦA AGENT') + '   /   Bản tạm\n');
  check('Hai test gốc', [base], 2);

  await ask('1. Lịch 09:00–10:00 và 10:00–11:00 liền kề. Test mới đòi 409. Sửa gì?');
  check('Hai kỳ vọng trái nhau', [base, 'demo/conflict.case.js'], 3,
    { name: 'Test sai', reason: '201 !== 409' });
  console.log('TC02 cho phép đặt liền kề. Loại test sai khỏi lần chạy tiếp theo, giữ nguyên API.');

  await ask('2. Nếu chỉ chặn lịch trùng khít, ba test yếu có báo lỗi chồng giờ không?');
  inject('start < b.end && b.start < end', 'start === b.start && end === b.end');
  check('Ba test yếu', ['demo/weak.case.js'], 3, null, true);
  await ask('Vẫn với lỗi đó, test gốc kiểm tra đúng mã 409 sẽ thế nào?');
  check('Test gốc bắt được lỗi', [base], 2,
    { name: 'đặt chồng giờ', reason: '201 !== 409' });

  await ask('3. Nếu API trả 409 nhưng đổi giờ lịch cũ từ 09:00 thành 09:30 thì sao?');
  inject('if (clash) return send(409,',
    'if (clash) bookings[0].start = start;\n      if (clash) return send(409,');
  check('Chỉ kiểm tra mã và số lịch khi từ chối', [base], 2, null, true);
  await ask('Thêm TC03 so sánh toàn bộ danh sách trước và sau. Lỗi còn lọt qua không?');
  check('Test mới bắt được thay đổi dữ liệu', full, 3,
    { name: 'TC03', reason: 'Lịch cũ đã bị thay đổi' });

  console.log('\n' + violet('─'.repeat(54)) + '\n' + cyan('◆ KHÔI PHỤC API'));
  writeFileSync(app, original);
  check('Khôi phục API đúng và chạy lại', full, 3);
  console.log(green('\n✓ Demo hoàn tất.') + ' Các lần đỏ đều đúng nguyên nhân dự kiến.');
} finally {
  input?.close();
  rmSync(work, { recursive: true, force: true });
}
