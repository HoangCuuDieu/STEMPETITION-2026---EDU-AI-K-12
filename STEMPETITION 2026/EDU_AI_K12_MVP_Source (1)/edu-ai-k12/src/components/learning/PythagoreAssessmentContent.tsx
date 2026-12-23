import { QuizDiagram, type Diagram } from '../assistant/QuizDiagram';

const topic = 'Toán · Kiểm tra tổng hợp Pythagore';

const triangle = {
  kind:'diagram', caption:'Tam giác ABC có độ dài ba cạnh như hình.',
  points:[{id:'A',x:16,y:68,label:'A'},{id:'B',x:52,y:20,label:'B'},{id:'C',x:52,y:68,label:'C'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'A'}],
  labels:[{x:25,y:40,text:'15 cm'},{x:61,y:44,text:'12 cm'},{x:34,y:76,text:'9 cm'}],
} satisfies Diagram;

const trapezoid = {
  kind:'diagram', caption:'Hình thang cân ABCD với AB song song CD.',
  points:[{id:'A',x:14,y:80,label:'A'},{id:'B',x:86,y:80,label:'B'},{id:'C',x:66,y:32,label:'C'},{id:'D',x:34,y:32,label:'D'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'D'},{from:'D',to:'A'}],
  labels:[{x:50,y:88,text:'18 cm'},{x:50,y:24,text:'8 cm'},{x:15,y:55,text:'13 cm'},{x:85,y:55,text:'13 cm'}],
} satisfies Diagram;

const exteriorHeight = {
  kind:'diagram', caption:'Chân đường cao H nằm ngoài đoạn BC, với thứ tự H, B, C trên cùng đường thẳng.',
  points:[{id:'A',x:20,y:32,label:'A'},{id:'H',x:20,y:80,label:'H'},{id:'B',x:40,y:80,label:'B'},{id:'C',x:84,y:80,label:'C'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'A'},{from:'A',to:'H'},{from:'H',to:'B'}],
  rightAngles:[{vertex:'H',from:'A',to:'B'}],
  labels:[{x:12,y:56,text:'12 cm'},{x:35,y:52,text:'13 cm'},{x:58,y:51,text:'20 cm'}],
} satisfies Diagram;

const twoPoles = {
  kind:'diagram', caption:'Hai cột thẳng đứng trên cùng nền ngang, dây nối hai đỉnh.',
  points:[{id:'A',x:25,y:88,label:'A'},{id:'B',x:25,y:68,label:'B'},{id:'C',x:61,y:88,label:'C'},{id:'D',x:61,y:20,label:'D'}],
  segments:[{from:'A',to:'B'},{from:'A',to:'C'},{from:'C',to:'D'},{from:'B',to:'D'}],
  rightAngles:[{vertex:'A',from:'B',to:'C'},{vertex:'C',from:'A',to:'D'}],
  labels:[{x:16,y:78,text:'5 m'},{x:71,y:54,text:'17 m'},{x:43,y:95,text:'9 m'}],
} satisfies Diagram;

export const assessmentExercises = [
  {topic, question:'Tam giác ABC có AB = 15 cm, AC = 9 cm và BC = 12 cm. Sau khi kiểm tra tam giác vuông, xét góc A. Cạnh kề với góc A là cạnh nào?', figure:triangle,
    options:['AB','BC','AC','Không xác định được'], correct:'C',
    explanation:'AC² + BC² = 81 + 144 = 225 = AB². Theo định lí Pythagore đảo, ABC vuông tại C. AB là cạnh huyền. Xét góc A, AC là cạnh góc vuông đi qua A nên là cạnh kề.', followUp:'Nếu xét góc B, cạnh kề với góc đó là cạnh nào?'},
  {topic, type:'true_false', question:'Hai hình vuông dựng trên hai cạnh góc vuông có diện tích 144 cm² và 25 cm². Chu vi hình vuông dựng trên cạnh huyền bằng 52 cm.',
    correct:'true', explanation:'Diện tích hình vuông trên cạnh huyền bằng 144 + 25 = 169 cm². Cạnh huyền dài √169 = 13 cm, nên chu vi hình vuông bằng 4 × 13 = 52 cm.', followUp:'Vì sao cần lấy căn bậc hai của 169 trước khi tính chu vi?'},
  {topic, type:'matching', question:'Ghép mỗi dữ kiện của tam giác vuông với độ dài chính xác của cạnh còn thiếu.',
    items:['Hai cạnh góc vuông 11 cm và 60 cm','Cạnh huyền 29 cm và một cạnh góc vuông 21 cm','Hai cạnh góc vuông 5 cm và 6 cm'], targets:['√61 cm','61 cm','20 cm'], correct:'2,3,1',
    explanation:'Lần lượt tính √(121 + 3600) = 61 cm, √(841 − 441) = 20 cm và √(25 + 36) = √61 cm.', followUp:'Trong hai kết quả 61 cm và √61 cm, vì sao một kết quả là số nguyên còn kết quả kia không phải số nguyên?'},
  {topic, type:'ordering', question:'Sắp xếp trình tự chứng minh tam giác ABC có AB = AC = 2√2 cm và BC = 4 cm vuông tại A.',
    items:['Theo định lí Pythagore đảo, góc BAC bằng 90°','Tính AB² + AC² = 8 + 8 = 16 và BC² = 16','Xác định BC là cạnh dài nhất và 2√2 + 2√2 > 4','Suy ra AB² + AC² = BC²'],
    correct:'3,2,4,1', explanation:'Ba độ dài tạo thành tam giác. Tính AB² + AC² = 16 và BC² = 16, rồi áp dụng định lí Pythagore đảo để suy ra tam giác vuông tại A.', followUp:'Vì sao không cần làm tròn số 2√2 để chứng minh tam giác vuông?'},
  {topic, type:'short_answer', question:'Hình thang cân ABCD có hai đáy AB = 18 cm, CD = 8 cm và hai cạnh bên AD = BC = 13 cm. Khi hạ hai đường cao từ C và D xuống AB, hai đoạn thừa ở hai đầu đáy lớn bằng nhau. Tính diện tích hình thang theo cm². Chỉ nhập số.', figure:trapezoid,
    correct:'156', alternatives:[], answerKind:'number', explanation:'Hạ DH và CK vuông góc AB. Tứ giác HKCD là hình chữ nhật nên HK = CD = 8 cm. Vì AH = KB, mỗi đoạn bằng (18 − 8) ÷ 2 = 5 cm. Trong tam giác ADH vuông tại H, DH = √(13² − 5²) = 12 cm. Diện tích hình thang bằng (18 + 8) × 12 ÷ 2 = 156 cm².', followUp:'Vì sao phải chia hiệu hai đáy cho 2 trước khi áp dụng định lí Pythagore?'},
  {topic, type:'short_answer', question:'Cho tam giác ABC có đường cao AH. Chân đường cao H nằm ngoài đoạn BC, theo thứ tự H, B, C. Biết AH = 12 cm, AB = 13 cm, AC = 20 cm. Tính diện tích tam giác ABC theo cm². Chỉ nhập số.', figure:exteriorHeight,
    correct:'66', alternatives:[], answerKind:'number', explanation:'Tam giác ABH vuông tại H cho BH = √(13² − 12²) = 5 cm. Tam giác ACH vuông tại H cho CH = √(20² − 12²) = 16 cm. Vì H, B, C thẳng hàng theo thứ tự đó nên BC = CH − BH = 11 cm. Diện tích tam giác ABC bằng 11 × 12 ÷ 2 = 66 cm².', followUp:'Khi chân đường cao nằm giữa B và C, phép tính BC sẽ thay đổi như thế nào?'},
  {topic, type:'short_answer', question:'Hai cột thẳng đứng cao 5 m và 17 m trên cùng một nền ngang, có chân cột cách nhau 9 m. Một sợi dây thẳng được nối từ đỉnh cột thấp đến đỉnh cột cao. Nếu cần chừa thêm 0,5 m ở mỗi đầu dây để buộc, tổng chiều dài dây cần dùng là bao nhiêu mét? Chỉ nhập số.', figure:twoPoles,
    correct:'16', alternatives:[], answerKind:'number', explanation:'Chênh lệch độ cao hai đỉnh là 17 − 5 = 12 m. Đoạn dây nối hai đỉnh là cạnh huyền của tam giác vuông có hai cạnh góc vuông 9 m và 12 m, nên dài √(81 + 144) = 15 m. Cộng phần chừa ở hai đầu, tổng chiều dài là 15 + 0,5 + 0,5 = 16 m.', followUp:'Vì sao phải dùng hiệu chiều cao giữa hai cột khi lập tam giác vuông?'},
];

export function AssessmentTheory() {
  return <div className="space-y-4">
    <p>Đây là bài kiểm tra tổng hợp cuối lộ trình. Bạn sẽ vận dụng kiến thức đã học để tự xác định giả thiết, chọn cách giải và kiểm tra kết quả trong nhiều dạng bài.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-xl border border-indigo-100 p-3"><h4 className="text-sm font-bold text-violet-900">Nhận diện và lập hệ thức</h4><p className="mt-1 text-sm">Cạnh huyền c đối diện góc vuông. Cạnh kề, cạnh đối phụ thuộc vào góc nhọn đang xét. Với a, b là hai cạnh góc vuông, a² + b² = c².</p></div>
      <div className="rounded-xl border border-indigo-100 p-3"><h4 className="text-sm font-bold text-violet-900">Tìm độ dài và diện tích</h4><p className="mt-1 text-sm">c = √(a² + b²), a = √(c² − b²). Hình vuông dựng trên c có diện tích bằng tổng diện tích hai hình vuông dựng trên a và b.</p></div>
      <div className="rounded-xl border border-indigo-100 p-3"><h4 className="text-sm font-bold text-violet-900">Kiểm tra tam giác vuông</h4><p className="mt-1 text-sm">Với 0 &lt; a ≤ b ≤ c, kiểm tra a + b &gt; c. Nếu a² + b² = c², áp dụng định lí đảo để kết luận góc đối diện c bằng 90°.</p></div>
      <div className="rounded-xl border border-indigo-100 p-3"><h4 className="text-sm font-bold text-violet-900">Vận dụng nhiều bước</h4><p className="mt-1 text-sm">Có thể kẻ đường cao, chia hình hoặc chuyển tình huống thực tế thành tam giác vuông; sử dụng bộ ba Pythagore khi phù hợp.</p></div>
    </div>
    <p className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">Hãy tự trình bày lời giải trước khi kiểm tra đáp án. Sau mỗi bài, đọc lời giải để đối chiếu cách làm và hỏi trợ lý nếu cần giải thích thêm.</p>
  </div>;
}

export function AssessmentExerciseFigure({index}:{index:number}) {
  return <QuizDiagram figure={assessmentExercises[index]?.figure}/>;
}
