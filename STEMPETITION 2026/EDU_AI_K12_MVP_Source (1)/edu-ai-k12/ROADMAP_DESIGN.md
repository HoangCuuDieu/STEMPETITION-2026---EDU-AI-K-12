# Thiết kế lưu trữ lộ trình học tập

Tài liệu này ghi lại kiến trúc đã thống nhất cho giai đoạn sau khi hoàn thành lộ trình Pythagore mẫu.

## Cấu trúc dữ liệu dự kiến trên Supabase

| Bảng | Nội dung |
| --- | --- |
| `roadmap_templates` | Mẫu lộ trình, phiên bản, mục tiêu chung, thứ tự mục tiêu nhỏ, kiến thức cố định, bài tập và hình minh họa có sẵn. |
| `student_roadmaps` | ID người học, ID và phiên bản mẫu, nội dung tùy chỉnh nếu có, tiến độ và instruction học tập thích ứng. |
| `roadmap_messages` | Lịch sử chung của lộ trình, mã mục tiêu tại thời điểm gửi, nội dung hội thoại, câu hỏi luyện tập và kết quả người học đã nộp. |

Mỗi tài khoản học sinh bắt đầu với một lộ trình Pythagore và hồ sơ thích ứng trống giống nhau. Kiến thức và bài tập mẫu được tham chiếu từ cùng một phiên bản mẫu. Khi học sinh chủ động thay đổi nội dung muốn học, lưu bản kiến thức tùy chỉnh cho lộ trình cá nhân.

## Hai phần instruction của cùng một trợ lý

### Instruction kiến thức (cập nhật ít)

- Kiến thức chung của cả lộ trình, mục tiêu trọng tâm, quy ước và thuật ngữ.
- Danh sách mục tiêu nhỏ theo thứ tự từ nền tảng đến vận dụng.
- Kiến thức cần nắm, kiến thức tiên quyết, ví dụ, hình minh họa và bài tập có sẵn của từng mục tiêu.
- Mã ổn định của từng mục tiêu, dùng để xác định kiến thức cần tham chiếu khi người học gửi câu hỏi.

### Instruction học tập thích ứng (cập nhật thường xuyên)

- Tiến độ và trạng thái từng mục tiêu.
- Kiến thức đã thể hiện qua bài làm, điểm còn nhầm, nội dung cần luyện tiếp.
- Cách giải thích hoặc cách luyện tập mà người học chủ động ưu tiên.
- Cập nhật dựa trên kết quả đã nộp hoặc bằng chứng thực tế, tránh kết luận năng lực chỉ từ một lần trả lời sai hoặc câu hỏi đơn thuần.

Hai phần có thể được lưu trong một đối tượng có trường riêng để cập nhật độc lập. Trợ lý không tạo một bộ instruction thích ứng mới cho từng mục tiêu nhỏ.

## Luồng hội thoại

1. Xác thực tài khoản và quyền sở hữu lộ trình.
2. Nhận mã mục tiêu hiện tại cùng câu hỏi.
3. Nạp quy tắc trợ lý chung, lớp từ tài khoản, instruction kiến thức và instruction thích ứng của lộ trình.
4. Đọc nội dung mục tiêu hiện tại, các kiến thức tiên quyết liên quan và lịch sử chung của lộ trình. Hội thoại từ các mục tiêu trước vẫn có thể được truy xuất.
5. Gemini trả lời, xác minh câu hỏi luyện tập khi có yêu cầu và lưu kết quả trong lịch sử lộ trình cùng mã mục tiêu.
6. Cập nhật hồ sơ thích ứng khi có bằng chứng mới. Tiến độ hoàn thành do học sinh xác nhận hoặc hoàn tác.

Lịch sử lộ trình được tổ chức theo quyền sở hữu và tách khỏi hội thoại của Trợ lý AI chung. Câu hỏi luyện tập phát sinh hiển thị dưới mục tiêu đã tạo ra nó, trong khi trợ lý có thể sử dụng bối cảnh xuyên suốt các mục tiêu.

## Chuyển đổi từ bản mẫu

Khi hoàn thiện 12 mục tiêu Pythagore, dùng chúng làm mẫu chuẩn của thiết kế. Sau đó xây dựng lưu trữ Supabase, di chuyển tiến độ và bài luyện tập cục bộ còn có thể truy xuất vào lộ trình của đúng tài khoản và triển khai cơ chế tạo lộ trình tùy chỉnh. Nội dung học phải có kiến thức đầy đủ, ví dụ chính xác và bài tập đa dạng theo thứ tự kiến thức tiên quyết.
