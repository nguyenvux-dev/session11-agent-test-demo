# Lỗi test của Agent

Bài thực hành AIDD, Session 11, Lesson 03. Dựa trên [Session11 Demo Starter Kit](https://github.com/AI-Driven-Software-Development-BBUN/Session11_Demo_Starter_Kit/tree/ceecc50). Giữ nguyên API cùng hai test gốc. Bổ sung một test kiểm tra dữ liệu và ba tình huống để đánh giá test do agent viết.

**Câu hỏi chính** — Nếu API từ chối yêu cầu đặt trùng, danh sách vẫn có một lịch nhưng giờ bắt đầu đã bị đổi, test có báo lỗi không?

## Chạy trên máy

Dùng Node.js 22 hoặc 24. Không cần cài thư viện, cấu hình cơ sở dữ liệu hay khởi động máy chủ riêng.

```sh
git clone https://github.com/nguyenvux-dev/session11-agent-test-demo.git
cd session11-agent-test-demo
npm test
npm run present
```

- **npm test** chạy ba test đúng trên API hiện tại. Kết quả mong đợi là 3/3 qua.
- **npm run present** dừng ở từng câu hỏi. Nhấn Enter để xem kết quả. Chạy trong terminal tương tác của IDE.
- **npm run demo** tự chạy toàn bộ kịch bản. Lệnh trả mã 0 khi từng lượt đều đúng dự kiến, kể cả những lượt cố ý làm test trượt. Nếu sai tên test trượt, sai nguyên nhân hoặc sai số lượng, lệnh sẽ báo lỗi.

Mỗi test gọi máy chủ HTTP thật với dữ liệu trong bộ nhớ riêng. Kịch bản chỉ sửa bản sao trong thư mục tạm và dọn bản sao sau khi chạy. Hai file có đuôi .case.js là ví dụ cố ý viết sai, chỉ được gọi trong demo.

## Tiêu chí nghiệm thu

Cùng phòng A, cùng ngày 16/01/2030, đã có lịch 09:00–10:00.

| Mã | Khi đặt thêm | Điều cần kiểm tra |
| --- | --- | --- |
| TC01 | 09:30–10:30 | Trùng 30 phút. API từ chối với mã 409, số lịch vẫn là một. |
| TC02 | 10:00–11:00 | Hai lịch liền kề. API tạo lịch mới với mã 201. |
| TC03 | 09:30–10:30 | Sau khi nhận 409, đọc lại danh sách. Mọi trường của lịch ban đầu phải giữ nguyên. |

[Hai test gốc](tests/booking.test.js) kiểm tra TC01 và TC02. [Test bổ sung](tests/integrity.test.js) kiểm tra TC03 bằng assert.deepEqual trên hai lần đọc dữ liệu qua API.

## Kịch bản trình bày trong 3–5 phút

### 1. Hai test mâu thuẫn

Mở [test cố ý sai](demo/conflict.case.js). Hỏi lớp liệu buổi thứ hai được bắt đầu đúng lúc buổi đầu kết thúc hay không. Nhấn Enter. Kết quả là 2/3 qua, với dòng lỗi `201 !== 409`. Theo TC02, API đúng. Test mới yêu cầu sai nên được loại khỏi lượt chạy tiếp theo.

### 2. Ba test xanh vô nghĩa

Kịch bản tạm sửa điều kiện kiểm tra để chỉ chặn hai lịch trùng khít. Hệ thống nhận nhầm lịch chồng giờ và trả 201. [Ba test yếu](demo/weak.case.js) đều qua vì chỉ ghi log, so lỏng hoặc kiểm tra phản hồi giả. Nhấn Enter lần nữa để chạy hai test gốc trên cùng API bị lỗi. TC01 trượt vì yêu cầu đúng mã 409.

### 3. Có một lịch, nhưng có còn là lịch cũ?

Kịch bản bỏ lỗi trước rồi cố ý đổi giờ lịch đầu tiên thành 09:30 ngay trước khi trả 409. Cả hai test gốc vẫn qua. Lệnh kiểm tra độ dài danh sách chỉ xác nhận còn một lịch. Nhấn Enter để chạy thêm TC03. Kết quả là 2/3 qua, với phần chênh lệch sau.

```diff
+ start: '09:30'
- start: '09:00'
```

Dòng cộng là giá trị thực nhận. Dòng trừ là giá trị ban đầu cần giữ. Sau khi khôi phục code đúng, cả ba test đều qua.

Ví dụ này minh họa cùng nguyên lý với slide 11. Starter kit chưa hỗ trợ lịch lặp theo tuần nên demo dùng lỗi thay đổi dữ liệu thay cho lỗi giới hạn 12 tuần. Số liệu trên terminal là kết quả chạy thực tế của dự án này.

## Câu giao cho agent để thực hành

> Hãy đọc TC01–TC03 và chạy npm test. Đối chiếu từng phép kiểm tra với tiêu chí. Không sửa hoặc xóa test để làm xanh. Nếu phát hiện mâu thuẫn, nêu tên test, tiêu chí liên quan và dừng chờ xác nhận. Chỉ thử tạo lỗi trong bản sao tạm.

Sau khi chạy [kịch bản](demo/run.js), dùng `git status --short` để kiểm tra thư mục làm việc. Xem phần test được bổ sung bằng `git diff ceecc50..HEAD -- tests`.

**Kết luận** — Khi duyệt test, hãy hỏi “Nếu hành vi này sai thì phép kiểm tra nào sẽ trượt?”.
