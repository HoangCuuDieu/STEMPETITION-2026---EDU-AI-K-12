# Thiết kế lưu trữ lộ trình học tập

Tài liệu này ghi lại kiến trúc đã thống nhất cho giai đoạn sau khi hoàn thành lộ trình Pythagore mẫu.

## Quyết định thiết kế cho phiên bản lớp 11

Các quyết định dưới đây áp dụng cho phiên bản dự thi tiếp theo. Các phần về Pythagore bên dưới ghi lại mẫu kỹ thuật trước đây. Đây là thiết kế đã thống nhất, chưa phải danh sách tính năng đã triển khai.

### Phạm vi và phân công

- Sản phẩm phục vụ lớp 11. Cộng sự phụ trách Kho kiến thức, bổ sung dần bài giảng do giáo viên cung cấp. Sách giáo khoa là tài liệu tham chiếu khi cần. Ghi rõ phiên bản, bài, mục, trang nếu có, nguồn cung cấp và trạng thái rà soát. Phân biệt bài giảng gốc, nội dung nhóm biên soạn và câu hỏi do AI tạo.
- Người phụ trách lộ trình tập trung vào độ ổn định, cá nhân hóa và chất lượng hướng dẫn của Trợ lý. Ưu tiên dùng ví dụ bài làm đã ẩn danh và nhận xét của giáo viên để kiểm thử. Nếu thiếu nguồn cho phần trọng tâm, chỉ rõ phạm vi đã có để học sinh có thể thu hẹp mục tiêu.

### Danh mục kỹ năng chung

- Mở rộng danh mục dần theo học liệu. Một kỹ năng có mã cố định, môn, lớp, chủ đề, tên hiển thị, mô tả việc học sinh làm được, các cách gọi tương đương và các kỹ năng gần nghĩa cần phân biệt. Môn học dùng để thu hẹp phạm vi tra cứu. Mỗi câu lưu một hoặc nhiều mã trong `skill_ids`.
- Ví dụ `phy-osc-003` (mã minh họa) thuộc Vật lý 11, Dao động điều hòa. Tên hiển thị là “Đổi tần số sang tần số góc”. Biết f theo Hz, tính ω theo rad/s bằng ω = 2πf. “Tính omega từ tần số” là một cách gọi tương đương. Tìm ω từ chu kỳ T là kỹ năng liên quan có thể kiểm tra riêng.
- Khi thêm học liệu, máy chủ lọc theo môn, ưu tiên chủ đề, tra tên và cách gọi đã chuẩn hóa. Dùng lại mã khi có một kết quả khớp rõ ràng. Nếu còn nghi ngờ, tìm theo nghĩa của tên và mô tả, chỉ đưa khoảng 3–5 ứng viên gần nhất cho Gemini đối chiếu. Nếu vẫn chưa rõ, người phụ trách học liệu duyệt trước khi thêm mã chung.
- Gắn mã khi biên soạn câu hỏi hoặc ngay trong lượt Trợ lý tạo câu mới. Khi học sinh nộp bài, dùng lại mã gắn sẵn. Học sinh thấy tên kỹ năng bằng tiếng Việt.

### Ba bước cá nhân hóa xuyên suốt trang web

1. **Ghi nhận bằng chứng.** Tự động ghi bài làm theo tài khoản từ Trợ lý AI chung, bài luyện trong lộ trình và các hoạt động đánh giá trên web. Ghi được nguồn bài, mã câu, mã kỹ năng, thời điểm, câu trả lời, kết quả, mức gợi ý và lần làm lại. Một lần nộp sai câu có nhiều mã là một bằng chứng, chưa đủ để quy lỗi cho từng kỹ năng. Mở mô hình, bỏ qua bài hay xác nhận học xong chỉ phản ánh hoạt động và tiến độ. Hỏi lại có thể cần giải thích thêm; thường xuyên hỏi sâu có thể cho thấy mong muốn nâng cao.
2. **Kiểm tra lại nhận định.** Phân biệt điều quan sát được với nguyên nhân dự đoán. Dùng câu ngắn có dữ kiện mới để phân biệt lỗi, ưu tiên xem học sinh có tự vận dụng được sau khi từng cần trợ giúp. Cho học sinh xem căn cứ, sửa nhận định hoặc bỏ qua gợi ý.
3. **Điều chỉnh lộ trình.** Khi tạo, đọc hồ sơ chung và bằng chứng liên quan đến mục tiêu ngay cả khi ô cá nhân hóa để trống. Dùng yêu cầu của người học để bổ sung hoặc sửa thông tin. Duy trì hồ sơ riêng cho từng lộ trình, gồm kiến thức cần cải thiện và muốn nâng cao. Trợ lý có thể thay đổi ví dụ và bài luyện trong mục tiêu. Khi đề xuất thêm, bỏ hoặc đổi thứ tự mục tiêu, trình bày lý do và để học sinh quyết định. Cập nhật hoặc gỡ đề xuất ôn khi có bằng chứng tiến bộ, giữ lịch sử để đối chiếu.

### Vị trí và hành vi “Kiểm tra ngay”

- **Biểu mẫu tạo lộ trình:** sau khi nhập và rời ô mục tiêu, nếu có bằng chứng phù hợp, hiện khung gợi ý dưới ô cá nhân hóa và trên nút tạo. Cho phép xem bài làm liên quan, kiểm tra ngay trong khung hoặc bỏ qua phần ôn. Hiển thị điều chỉnh dự kiến trước khi tạo.
- **Trợ lý AI chung:** chuẩn bị thẻ kiểm tra cùng lượt trả lời. Ban đầu chỉ hiện đề xuất với kiểu khung Kiểm tra nhanh. Bấm “Kiểm tra ngay” chuyển chính khung đó thành bài tập, không cần thêm lượt gọi Gemini để mở đề.
- **Mục tiêu liên quan:** đặt thẻ dưới lời giải câu vừa làm sai. Nếu bằng chứng từ nơi khác, đặt sau lý thuyết và trước bài luyện đầu tiên. Mỗi lúc chỉ hiện một đề xuất.
- **Ôn tập kiến thức chưa vững:** đặt bảng “Câu cần kiểm tra lại” dưới bộ câu hỏi có sẵn. Mỗi dòng có tên kỹ năng, lý do và nút mở. Thẻ ở bài học và dòng trong bảng tham chiếu cùng một câu kiểm tra của học sinh. Kết quả cập nhật cả hai nơi, tránh giao lại câu đã hoàn thành. Bảng theo dõi không làm tăng số câu mặc định.
- **Tình huống trình diễn:** học sinh nhầm f và ω trong hai bài ở Trợ lý AI chung, để trống ô cá nhân hóa khi tạo lộ trình dao động, xem hai bài làm, rồi làm một câu mới. Cho thấy đề xuất khác nhau khi học sinh tự giải thích đúng và khi lỗi vẫn lặp lại.

Các tiêu chí về số lần sai, thời gian giữa hai lần kiểm tra, cách tính mức trợ giúp và điều kiện xác nhận tiến bộ cần được chốt cùng giáo viên. Các con số trong tình huống trình diễn chỉ là ví dụ.

## Cấu trúc dữ liệu trên Supabase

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
- Danh sách mã chuyên đề Kho kiến thức liên quan ở cấp lộ trình, có thứ tự ưu tiên, có thể rỗng. Mỗi mục tiêu nhỏ cũng có thể có một hoặc nhiều mã chuyên đề nguồn, hoặc không có mã nếu kiến thức của mục tiêu không tương ứng với bất kỳ chuyên đề nào. Chỉ dùng mã thực sự tồn tại trong Kho kiến thức.

### Instruction học tập thích ứng (cập nhật thường xuyên)

- Tiến độ và trạng thái từng mục tiêu.
- Kiến thức đã thể hiện qua bài làm, điểm còn nhầm, nội dung cần luyện tiếp.
- Cách giải thích hoặc cách luyện tập mà người học chủ động ưu tiên.
- Cập nhật dựa trên kết quả đã nộp hoặc bằng chứng thực tế, tránh kết luận năng lực chỉ từ một lần trả lời sai hoặc câu hỏi đơn thuần.
- Chia hồ sơ thích ứng của lộ trình thành hai nhóm: Kiến thức cần cải thiện và Kiến thức muốn nâng cao. Cả hai nhóm trống khi mới tạo lộ trình.
- Ghi nhận từng câu trả lời sai cùng mã mục tiêu và kiến thức liên quan; cập nhật ghi nhận khi người học sửa được lỗi. Câu hỏi lặp lại về cùng một nội dung có thể là dấu hiệu còn vướng, cần xem xét cùng kết quả bài làm và ngữ cảnh. Yêu cầu luyện tập lại ở mức khó hơn hoặc nhiều lần hỏi sâu một chủ đề là căn cứ để ghi nhận mong muốn nâng cao. Không tự suy ra năng lực từ việc bỏ qua bài, câu hỏi đơn lẻ hoặc sở thích học sâu.

Hai phần có thể được lưu trong một đối tượng có trường riêng để cập nhật độc lập. Trợ lý không tạo một bộ instruction thích ứng mới cho từng mục tiêu nhỏ.

## Luồng hội thoại

1. Xác thực tài khoản và quyền sở hữu lộ trình.
2. Nhận mã mục tiêu hiện tại cùng câu hỏi.
3. Nạp quy tắc trợ lý chung, lớp từ tài khoản, instruction kiến thức và instruction thích ứng của lộ trình.
4. Đọc nội dung mục tiêu hiện tại, các kiến thức tiên quyết liên quan và lịch sử chung của lộ trình. Hội thoại từ các mục tiêu trước vẫn có thể được truy xuất.
5. Gemini trả lời, xác minh câu hỏi luyện tập khi có yêu cầu và lưu kết quả trong lịch sử lộ trình cùng mã mục tiêu.
6. Cập nhật hồ sơ thích ứng khi có bằng chứng mới. Tiến độ hoàn thành do học sinh xác nhận hoặc hoàn tác.

Lịch sử lộ trình được tổ chức theo quyền sở hữu và tách khỏi hội thoại của Trợ lý AI chung. Câu hỏi luyện tập phát sinh hiển thị dưới mục tiêu đã tạo ra nó, trong khi trợ lý có thể sử dụng bối cảnh xuyên suốt các mục tiêu.

## Số lượng bài tập có sẵn

- Mỗi mục tiêu nhỏ có khoảng 4–5 câu hỏi luyện tập mặc định. Mục tiêu có nhiều kĩ năng cần kiểm tra hoặc mục tiêu tổng hợp được phép có 6–7 câu.
- Giới hạn tối đa là 7 câu có sẵn cho mỗi mục tiêu thông thường và 10 câu cho mục tiêu tổng hợp. Chọn các dạng bài phù hợp với nội dung, đi từ nhận biết đến vận dụng, ưu tiên mỗi câu kiểm tra một kĩ năng hữu ích.
- Học sinh có thể yêu cầu trợ lý tạo thêm bài khi cần. Bài tập phát sinh không tính vào giới hạn bài có sẵn.
- Sau này, bộ tạo lộ trình tùy chỉnh cần kiểm tra số câu có sẵn của từng mục tiêu trước khi lưu. Nếu vượt giới hạn, yêu cầu Gemini chọn lọc lại, bảo đảm không bỏ sót kĩ năng trọng tâm.
- Với mẫu Pythagore, mục tiêu ôn tập thích ứng (11) mở khóa khi người học xác nhận hoàn thành toàn bộ mục tiêu 1–10. Mục tiêu kiểm tra tổng hợp (12) mở sau khi hoàn thành mục tiêu 11. Nếu người học đánh dấu lại một mục tiêu tiên quyết là chưa hoàn thành, các mục tiêu phụ thuộc được khóa lại và cần xác nhận hoàn thành lại sau khi đủ điều kiện.

## Chuẩn bị mục tiêu ôn tập thích ứng

- Khi đủ điều kiện mở khóa và hồ sơ của lộ trình chưa có ghi nhận cần cải thiện hay muốn nâng cao, mở ngay bộ ôn tập chung mặc định gồm 7 câu. Việc chưa ghi nhận lỗi không đồng nghĩa với đã thành thạo nếu học sinh chưa có đủ bài làm.
- Nếu hồ sơ có nội dung thích ứng, tạo nội dung mục tiêu 11 thành hai phần tương ứng: kiến thức cần cải thiện, gồm giải thích lại, ví dụ và luyện tập lỗi đã ghi nhận; kiến thức muốn nâng cao, gồm ví dụ hoặc câu hỏi sâu hơn đúng chủ đề người học quan tâm. Tổng số bài tập có sẵn vẫn không vượt quá 7.
- Khi người học vừa hoàn thành đủ các mục tiêu 1–10, nếu cần tạo bài cá nhân hóa, đặt trạng thái đang chuẩn bị. Khóa mục tiêu 11 ở danh sách và nút chuyển mục tiêu, hiển thị “Trợ lý đang chuẩn bị...” cùng viền gradient xanh dương – xanh lá chuyển động quanh khung. Sau khi nội dung đã xác minh được lưu thành công, tắt hiệu ứng và mở mục tiêu 11. Quá trình chuẩn bị gắn với tài khoản và lộ trình, có thể tiếp tục khi chuyển trang hoặc tải lại; nếu thất bại, cho phép thử lại theo trạng thái đã lưu.

## Nguồn kiến thức và liên kết giao diện

- Khi tạo lộ trình tùy chỉnh, kiểm tra trước xem Kho kiến thức có đủ nội dung trọng tâm. Nếu thiếu nguồn cho kiến thức trọng tâm, báo chưa hỗ trợ chủ đề. Các mục tiêu nền tảng hoặc bổ trợ vẫn được phép không có mã chuyên đề trực tiếp.
- Gemini tạo kế hoạch kiến thức, lý thuyết, ví dụ, hình minh họa và bài tập dựa trên nguồn phù hợp và cấu trúc lộ trình mẫu. Lưu phiên bản nội dung sau khi xác minh để các lần trợ giảng sử dụng cùng nguồn kiến thức.
- Nút **Mở chuyên đề** ở trang tổng quan lộ trình lấy danh sách chuyên đề đã được liên kết theo thứ tự ưu tiên. Di chuột mở menu các tên chuyên đề; bấm trực tiếp nút chính mở chuyên đề đầu tiên. Nếu không có chuyên đề hợp lệ, ẩn nút này.
- Nút mở Phòng thí nghiệm hoặc Toán học 2D hoạt động theo tài nguyên tương ứng của lộ trình. Với mẫu Pythagore hiện tại, danh sách chuyên đề chỉ có “Định lí Pythagore trong tam giác vuông” và liên kết Toán học 2D được mở riêng.

## Tạo lộ trình tùy chỉnh bằng Gemini

1. Xác định nội dung trọng tâm từ yêu cầu và khối lớp học sinh. Tra cứu theo ý nghĩa, tiêu đề, từ khóa và nội dung chuyên đề để xác định các nguồn phù hợp.
2. Kiểm tra độ đầy đủ của nguồn. Nếu nội dung trọng tâm có đủ căn cứ, tiếp tục tạo lộ trình. Nếu nguồn nằm rải rác, tổng hợp các chuyên đề liên quan. Nếu thiếu phần bổ trợ, nêu phạm vi hỗ trợ. Nếu thiếu nguồn cho nội dung trọng tâm, thông báo chưa hỗ trợ chủ đề.
3. Tham khảo lộ trình Pythagore mẫu để sắp xếp mục tiêu theo kiến thức tiên quyết, giả định người học bắt đầu từ nền tảng, chia bài thành các bước nhỏ và tăng dần độ khó. Sau này bổ sung mẫu cho các môn khác.
4. Tạo kế hoạch, kiến thức, ví dụ, bài tập có sẵn và mô tả hình minh họa cho từng mục tiêu. Công thức dùng LaTeX. Hình học, đồ thị và hình tương tác dùng dữ liệu có cấu trúc như tọa độ, kích thước, nhãn, quan hệ hình học và quy tắc tương tác để trình dựng hình của web vẽ chính xác.
5. Kiểm tra kiến thức với nguồn đã chọn, thứ tự kiến thức tiên quyết, tính nhất quán của hình và ví dụ, cùng đáp án của cả năm dạng bài tập. Chỉ lưu phiên bản lộ trình đã được xác minh để người học sử dụng.
6. Lưu bản kiến thức ổn định và hồ sơ thích ứng. Bài tập phát sinh hoặc phản hồi mới được ghi vào lịch sử và hồ sơ tiến độ; các lượt gọi sau tiếp tục dựa trên cùng phiên bản kiến thức.

Mẫu Pythagore là chuẩn về cách thiết kế và trình bày. Kho kiến thức là nguồn căn cứ nội dung; khi có đủ nguồn, Gemini tổ chức nội dung theo mục tiêu của từng học sinh.

## Chuyển đổi từ bản mẫu

Khi hoàn thiện 12 mục tiêu Pythagore, dùng chúng làm mẫu chuẩn của thiết kế. Sau đó xây dựng lưu trữ Supabase, di chuyển tiến độ và bài luyện tập cục bộ còn có thể truy xuất vào lộ trình của đúng tài khoản và triển khai cơ chế tạo lộ trình tùy chỉnh. Nội dung học phải có kiến thức đầy đủ, ví dụ chính xác và bài tập đa dạng theo thứ tự kiến thức tiên quyết.

## Mẫu Pythagore phiên bản 1

Bảng `roadmap_templates` lưu một bản dùng chung theo khóa `(id, version)` và có `schema_version`. Hai trường JSONB là `knowledge_instruction` và `default_adaptive_instruction`. Mẫu gồm 12 mục tiêu và 67 bài tập, lấy từ toàn bộ lộ trình đã hoàn thiện. Dữ liệu khởi tạo của phiên bản 1 có trong `backend/data/pythagore_template.json`; khi khởi động, máy chủ chỉ thêm phiên bản còn thiếu và đọc lại từ cơ sở dữ liệu. Phiên bản đã xuất bản được giữ nguyên.

Kiến thức cố định gồm instruction chung, mã và bản chụp chuyên đề nguồn, liên kết mô hình, danh sách mục tiêu có ID ổn định, thứ tự, kiến thức tiên quyết, điều kiện mở khóa, instruction, lời chào, nội dung kiến thức, hình và bài tập. Mỗi bài có ID và mã kĩ năng. Nội dung trình bày là cây nút đã giới hạn thẻ và thuộc tính, hoặc khối văn bản LaTeX, hình vẽ có cấu trúc, widget tương tác đã đăng ký. Mỗi mục tiêu có dữ liệu văn bản riêng phục vụ trợ lý. Frontend và trợ lý đọc cùng bản mẫu qua API và truy vấn cơ sở dữ liệu.

Hồ sơ thích ứng mẫu có các nhóm sở thích học, kiến thức cần cải thiện và kiến thức muốn nâng cao. Việc tạo hồ sơ riêng, tiến độ và hội thoại xuyên mục tiêu trong Supabase vẫn thuộc giai đoạn tiếp theo. Phiên bản này tiếp tục sử dụng dữ liệu tiến độ và hội thoại cục bộ theo tài khoản để người học giữ được bài đã làm.

## Lượt 1 — lược đồ lưu trữ và hợp đồng tạo lộ trình

- **`roadmap_templates`** giữ nội dung mẫu dùng chung theo `(id, version)`. Mỗi tài khoản có thể có một bản học riêng cho mỗi mẫu, gắn với đúng phiên bản khi khởi tạo.
- **`student_roadmaps`** chứa chủ sở hữu, yêu cầu tạo, phiên bản định dạng, thông tin lộ trình, hồ sơ thích ứng và các ID mục tiêu đã hoàn thành. Lộ trình từ mẫu chỉ tham chiếu phiên bản mẫu. Lộ trình tùy chỉnh lưu kiến thức đã xác minh trong `knowledge_instruction`. Hai loại dùng cùng cấu trúc kiến thức khi đọc. `adaptive_instruction` nằm ở trường riêng để cập nhật mà không cần ghi lại bài học.
- **`roadmap_messages`** lưu một hội thoại chung của lộ trình. Mỗi tin nhắn có ID mục tiêu lúc gửi và thứ tự do cơ sở dữ liệu cấp. Gửi lại cùng ID không tạo bản sao. Xóa bản ghi lộ trình sẽ xóa hội thoại gắn với nó qua khóa ngoại.
- Backend kiểm tra chủ sở hữu theo phiên đăng nhập. Các bảng riêng tư bật RLS và thu hồi quyền trực tiếp của vai trò công khai trên Supabase. API đọc danh sách, chi tiết và hội thoại bắt đầu bằng `/api/roadmap/student`. Chỉ phần tạo lộ trình phía máy chủ sẽ gọi hàm lưu nội dung đã xác minh.
- `RoadmapCreationRequest` nhận `goal`, `subject`, `objective_count` và `preferences`. `VerifiedRoadmap` là cấu trúc đầu ra phiên bản 1. Nó kiểm tra ID và thứ tự mục tiêu, điều kiện tiên quyết, bản chụp nguồn, hình có cấu trúc và năm dạng bài luyện tập. Nguồn của từng mục tiêu có thể rỗng. Bản chụp nguồn ở cấp lộ trình lấy từ Kho kiến thức khi thực hiện lượt 2.
- Định dạng đầu ra dùng các khối `rich_text` và `diagram` cho lý thuyết. `prerequisite_ids` mô tả thứ tự kiến thức, còn `unlock_after` là điều kiện mở khóa. Kiểm tra cấu trúc là bước trước khi đối chiếu nội dung và giải thử bài tập ở lượt xác minh.

Lượt 1 cung cấp lược đồ, hợp đồng dữ liệu và API đọc. Giao diện Pythagore tiếp tục dùng tiến độ và hội thoại cũ trong trình duyệt cho đến khi nối luồng chuyển dữ liệu. Hai bảng riêng tư chỉ có dữ liệu khi được ghi qua luồng khởi tạo hoặc tạo lộ trình.

## Lượt 2 — Gemini dựng bản nháp có nguồn

Danh mục máy chủ được xuất từ cùng Kho kiến thức và Phòng thí nghiệm mà trang web đang dùng. Vercel xuất lại danh mục trước khi build. Chạy `bun run roadmap:catalog` để cập nhật bản xuất dùng khi phát triển cục bộ và `bun run roadmap:catalog --check` để đối chiếu bản đã lưu. Danh mục chứa 53 chuyên đề và 168 mô hình, gồm Toán 2D/3D, các mô phỏng Vật lý đã triển khai và mô hình cấu trúc Hóa học đã xác minh. Mô phỏng Vật lý đi kèm thông số thực, đơn vị, giới hạn và các giả thiết.

| Giai đoạn | Dữ liệu Gemini đọc | Kết quả bàn giao |
| --- | --- | --- |
| Chọn nguồn | Mục tiêu, sở thích, lớp tài khoản và danh mục thật | Nguồn chính và nguồn bổ trợ, đoạn trích làm căn cứ, mô hình gắn với nguồn và lý do chọn. Nếu thiếu nguồn trọng tâm thì dừng. |
| Lập dàn ý | Kết quả chọn nguồn, chuyên đề gốc, danh mục mô hình đã chọn và cách tổ chức mẫu Pythagore | Mục tiêu theo thứ tự, mã kĩ năng, kiến thức tiên quyết, điều kiện mở khóa và chuyên đề hoặc mô hình cho từng mục tiêu. |
| Soạn từng bài học | Dàn ý, mục tiêu hiện tại, kĩ năng đã giới thiệu, nguồn và mô hình của mục tiêu | Lý thuyết, ví dụ có lời giải, hình có tọa độ, instruction trợ giảng và hoạt động quan sát. |
| Tạo bài luyện tập | Bài học và kĩ năng đã chốt | Bài tập theo năm định dạng của web, đáp án, lời giải và câu hỏi đào sâu. Mỗi mục tiêu thường có 4–5 câu, tối đa 7; mục tiêu tổng hợp có thể đến 10. |

Nguồn trọng tâm phải có chuyên đề hỗ trợ. Mục tiêu nền tảng hoặc bổ trợ có thể có danh sách nguồn rỗng. Máy chủ đối chiếu mã và đoạn trích với danh mục trước khi dùng, đồng thời chèn bản chụp chuyên đề và tên mô hình thật vào bản nháp. Với `phys-02`, hoạt động có thể giữ vận tốc đầu, đổi gia tốc trong phạm vi mô hình cho phép, rồi so sánh vận tốc ở cùng thời điểm. Với mô hình phân tử, hoạt động chỉ yêu cầu quan sát cấu trúc, chẳng hạn xoay và xác định hình dạng phân tử.

Instruction đầy đủ nằm trong `backend/roadmap_instructions.py`. Luồng dựng nháp và lược đồ cho từng lần gọi nằm trong `backend/roadmap_generation.py`. Kết quả là `DraftRoadmap`, dành cho lượt xác minh nội dung và giải thử bài tập trước khi lưu. Giai đoạn này chưa mở nút gọi Gemini trên biểu mẫu.

## Lượt 3 — xác minh trước khi lưu

1. So bản chụp chuyên đề và tên, mã, loại mô hình với danh mục trên máy chủ.
2. Kiểm định toàn lộ trình về độ phủ, trình tự, điều kiện mở khóa và mức phù hợp với yêu cầu người học.
3. Giải độc lập toàn bộ bài tập từng mục tiêu. Lượt giải nhận đề và dữ kiện nhưng không nhận đáp án, lời giải hay các cách viết tương đương của bản nháp. Đối chiếu kết quả theo đúng cơ chế chấm hiện có. Nếu thiếu kết quả, câu mơ hồ hoặc đáp án bất đồng thì dừng.
4. Đọc bài học, ví dụ, bài tập, đáp án gốc, lời giải độc lập và dữ liệu mô hình cùng nhau để tìm mâu thuẫn, sai đơn vị hoặc thao tác không có trong mô hình.
5. Chuyển bản đã qua các bước thành `VerifiedRoadmap` và ghi Supabase trong một giao dịch. Lỗi xác minh không tạo bản ghi xuất bản. Một yêu cầu đã lưu thành công có thể đọc lại bằng cùng ID mà không gọi Gemini lần nữa.

Các instruction xác minh nằm trong `backend/roadmap_instructions.py`. Hàm `generate_student_roadmap` trong `backend/roadmap_review.py` là điểm tích hợp tạo, xác minh và lưu cho lượt nối giao diện. Bước xác minh không phải kết luận tuyệt đối về độ chính xác của nội dung. Giữ lỗi xác minh và bước đang chạy để có thể bổ sung luồng sửa, thử lại theo giai đoạn khi kết nối nền xử lý và giao diện.

## Lượt 4 — Tạo và mở lộ trình từ giao diện

Biểu mẫu gửi yêu cầu theo tài khoản. Mỗi bước tạo bài và xác minh ghi điểm tiếp tục vào `roadmap_generation_jobs`; chỉ một tiến trình hoạt động cho mỗi tài khoản. Trình duyệt gọi bước tiếp theo, trang tải lại đọc trạng thái từ Supabase. Nếu đóng trang, tiến trình tiếp tục từ điểm đã lưu khi vào lại. Lỗi tạm thời có thể thử lại; nếu không đủ nguồn trọng tâm, người học có thể sửa yêu cầu và tạo lại. Mỗi lộ trình hỗ trợ tối đa 12 mục tiêu.

Lộ trình chỉ xuất hiện trong danh sách khi xác minh và lưu thành công. Giao diện mở cùng cấu trúc bài học và hiển thị thao tác mô hình ở đúng mục tiêu. Tiến độ và hội thoại của lộ trình mới lưu theo tài khoản, còn bài làm trên từng thẻ tiếp tục dùng cơ chế lưu cục bộ hiện có.
