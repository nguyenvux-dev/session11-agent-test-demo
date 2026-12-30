# Minh chứng trao đổi và phản biện với AI

**AIDD, Session 11, Lesson 03 — Lỗi test của Agent**

Câu hỏi em muốn kiểm chứng là **khi AI báo tất cả test đều qua, em có thể kết luận lịch cũ vẫn nguyên vẹn không?**

## 1. Từ trao đổi với AI đến giả thuyết cần kiểm tra

Dưới đây là trích đoạn trao đổi trong lúc chuẩn bị bài. Phần phân tích và thực nghiệm phía sau là bản tổng hợp, không phải bản chép toàn bộ cuộc trò chuyện.

**Em hỏi**

> test là cảm biến là sao

**AI trả lời**

> Tuy nhiên, cảm biến chỉ phát hiện được sự cố trong phạm vi mà nó giám sát. Test cũng vậy, nó chỉ phát hiện được những lỗi nằm trong phạm vi mà chúng ta đã viết test.

Khi em hỏi thêm về ví dụ ở slide 11, AI giải thích rằng bộ test có thể bỏ lọt lỗi tăng giới hạn lịch lặp từ 12 lên 52 tuần. Tuy nhiên, [API của starter kit](../src/app.js) chưa có chức năng đặt lịch lặp. Vì vậy, em cần một ví dụ có thể kiểm tra trực tiếp trên mã nguồn được giao.

**Nhận định cụ thể của AI khi phân tích starter kit**

> Hệ thống trả 409 và vẫn còn một lịch, nhưng lịch cũ đã bị đổi giờ. Hai test gốc có thể bỏ sót lỗi này.

## 2. Phản biện bằng mã nguồn

Điểm khiến em nghi ngờ nhận định trên là [test gốc](../tests/booking.test.js#L5-L10) đã có tên “đặt chồng giờ cùng phòng bị từ chối, lịch cũ còn nguyên”. Nếu test này đã bảo vệ lịch cũ thì tại sao lại cần thêm test?

Đọc kỹ hai phép so cuối cho thấy test chỉ kiểm tra mã phản hồi và số phần tử.

```js
assert.equal((await app.book('2030-01-16', '09:30', '10:30')).status, 409);
assert.equal((await app.list()).length, 1);
```

Một danh sách có đúng một lịch vẫn có thể chứa giờ bắt đầu sai. Em dùng hai trạng thái sau để phân biệt điều test đã kiểm tra với điều tên test hứa hẹn.

| Sau khi từ chối yêu cầu đặt trùng | API đúng | API cố ý làm sai |
|---|---|---|
| Mã phản hồi | 409 | 409 |
| Số lịch | 1 | 1 |
| Lịch còn lại | 09:00–10:00 | 09:30–10:00 |
| Hai phép so trên | Đều qua | Đều qua |

Người đặt trước bị mất 30 phút dù cả hai phép so vẫn đúng. Để kiểm tra giả thuyết này, [kịch bản demo](../demo/run.js) thêm dòng sau vào **bản sao tạm** ngay trước khi trả 409.

```js
if (clash) bookings[0].start = start;
```

## 3. Bằng chứng chạy thực tế

![Tổng hợp kết quả sáu tình huống demo](Screenshot%202026-12-30%20153123.png)

Kết quả trích từ lệnh `node demo/run.js` trên Node.js v24.14.1, phiên bản mã nguồn [317fe78](https://github.com/nguyenvux-dev/session11-agent-test-demo/tree/317fe78).

```text
✓ 2/2 qua  ⚠ BỎ LỌT LỖI  Chỉ kiểm tra mã và số lịch khi từ chối
✗ 2/3 qua  Test mới bắt được thay đổi dữ liệu
  ✗ TC03: từ chối lịch chồng giờ phải giữ nguyên toàn bộ dữ liệu cũ
    Lịch cũ đã bị thay đổi sau khi API trả 409
    Thực tế   start: '09:30',
    Mong đợi  start: '09:00',
✓ 3/3 qua  Khôi phục API đúng và chạy lại
```

Hai lượt đầu chạy trên **cùng một bản API bị lỗi**. Điểm khác duy nhất là lượt thứ hai có thêm [TC03](../tests/integrity.test.js#L5-L17). Test này đọc danh sách qua API trước và sau yêu cầu rồi dùng `assert.deepEqual(after, before)`. Dòng chênh lệch 09:30 và 09:00 xác nhận test trượt đúng nguyên nhân. Khi khôi phục API, cả ba test cùng qua mà không đổi đáp án.

**Kết luận của em:** Nhận định của AI đúng với lỗi đổi giờ vừa thử. TC03 chứng minh được khả năng phát hiện lỗi này trong tình huống có một lịch. Muốn kiểm tra trường hợp có nhiều lịch, em sẽ tạo thêm lịch ở phòng B và xác nhận việc đặt trùng phòng A không làm thay đổi lịch phòng B.

## 4. Hai tình huống đối chiếu khi duyệt kết quả của AI

| Vấn đề cần phân xử | Bằng chứng | Quyết định của em |
|---|---|---|
| Hai lịch liền kề, test đòi 409 nhưng API trả 201. Có sửa API không? | [Test cố ý sai](../demo/conflict.case.js) trái TC02. Hai buổi chỉ chạm nhau lúc 10:00. Kết quả 2/3 qua. | Giữ API. Loại test trái tiêu chí khỏi bộ kiểm tra chính thức. |
| Hai lịch chồng nhau 30 phút, cả ba test đều xanh. Có thể chấp nhận không? | [Ba test yếu](../demo/weak.case.js) đều qua dù API trả 201. Trên cùng bản lỗi, test gốc đòi 409 trượt. | Sửa điều kiện kiểm tra trùng giờ. Giữ phép so chính xác với 409. |

Cả hai tình huống đều có dòng lỗi `201 !== 409` khi chạy test đòi 409. Lịch liền kề thì test sai. Lịch chồng giờ thì code sai. **Em dựa vào tiêu chí nghiệm thu để quyết định sửa ở đâu.**

## 5. Cách kiểm tra lại

Chạy tại thư mục gốc của repo.

```sh
npm test
npm run demo
git diff ceecc50..317fe78 -- src tests
```

Lệnh đầu chạy ba test chính thức. Lệnh thứ hai tái hiện các lần thử. Lệnh cuối cho thấy phần thay đổi trong hai thư mục src và tests chỉ gồm việc bổ sung tests/integrity.test.js. Có thể dùng `npm run present` để dừng trước mỗi kết quả và mời lớp dự đoán.
