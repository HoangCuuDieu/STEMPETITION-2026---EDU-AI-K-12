import { QuizDiagram, type Diagram } from '../assistant/QuizDiagram';

const topic = 'Toán · Ôn tập Pythagore';

const rightTriangle = {
  kind:'diagram', caption:'Tam giác ABC vuông tại A.',
  points:[{id:'A',x:20,y:77,label:'A'},{id:'B',x:20,y:24,label:'B'},{id:'C',x:87,y:77,label:'C'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'A'}],
  rightAngles:[{vertex:'A',from:'B',to:'C'}],
} satisfies Diagram;

const isoscelesTriangle = {
  kind:'diagram', caption:'Tam giác cân ABC có AB = AC.',
  points:[{id:'A',x:50,y:28,label:'A'},{id:'B',x:20,y:68,label:'B'},{id:'C',x:80,y:68,label:'C'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'A'}],
  labels:[{x:27,y:45,text:'10 cm'},{x:73,y:45,text:'10 cm'},{x:50,y:76,text:'12 cm'}],
} satisfies Diagram;

const walkingRoute = {
  kind:'diagram', caption:'Đường đi từ A đến B rồi đến C, và đoạn thẳng nối A với C.',
  points:[{id:'A',x:20,y:80,label:'A'},{id:'B',x:65,y:80,label:'B'},{id:'C',x:65,y:20,label:'C'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'A',to:'C'}],
  rightAngles:[{vertex:'B',from:'A',to:'C'}],
  labels:[{x:42,y:88,text:'60 m'},{x:75,y:50,text:'80 m'}],
} satisfies Diagram;

export const reviewExercises = [
  {topic, question:'Tam giác ABC vuông tại A. Xét góc B, cạnh nào là cạnh đối với góc B?', figure:rightTriangle,
    options:['AB','BC','AC','Không xác định được'], correct:'C',
    explanation:'BC là cạnh huyền vì đối diện góc vuông tại A. Xét góc B, cạnh AB đi qua B là cạnh kề và AC không đi qua B là cạnh đối.', followUp:'Khi đổi sang xét góc C, cạnh kề và cạnh đối thay đổi như thế nào?'},
  {topic, type:'true_false', question:'Hai hình vuông dựng trên các cạnh góc vuông có diện tích 16 cm² và 49 cm². Diện tích hình vuông dựng trên cạnh huyền là 33 cm².',
    correct:'false', explanation:'Hệ thức Pythagore cho biết diện tích hình vuông trên cạnh huyền bằng tổng diện tích hai hình vuông còn lại, tức 16 + 49 = 65 cm².', followUp:'Từ diện tích 65 cm², tính độ dài cạnh huyền bằng cách nào?'},
  {topic, type:'short_answer', question:'Một tam giác vuông có hai cạnh góc vuông dài 9 cm và 10 cm. Tính cạnh huyền theo cm, làm tròn đến hàng phần trăm. Chỉ nhập số.',
    correct:'13,45', alternatives:[], answerKind:'number', explanation:'Cạnh huyền bằng √(9² + 10²) = √181 cm ≈ 13,453624 cm. Làm tròn đến hàng phần trăm được 13,45 cm.', followUp:'Tại sao nên làm tròn ở cuối phép tính?'},
  {topic, type:'short_answer', question:'Một tam giác vuông có cạnh huyền dài 250 cm và một cạnh góc vuông dài 1,5 m. Tìm cạnh góc vuông còn lại theo mét. Chỉ nhập số.',
    correct:'2', alternatives:[], answerKind:'number', explanation:'Đổi 250 cm = 2,5 m. Độ dài cần tìm bằng √(2,5² − 1,5²) = √(6,25 − 2,25) = √4 = 2 m.', followUp:'Tại sao phải lấy hiệu hai bình phương trong bài này?'},
  {topic, type:'matching', question:'Ghép mỗi nhóm độ dài với kết luận đúng.',
    items:['1,2 m; 1,6 m; 2 m','4 cm; 5 cm; 6 cm','3 cm; 4 cm; 7 cm'], targets:['Không tạo thành tam giác','Tam giác vuông','Tam giác không vuông'], correct:'2,3,1',
    explanation:'Nhóm thứ nhất có 1,2² + 1,6² = 4 = 2² nên tạo thành tam giác vuông. Nhóm thứ hai có 4 + 5 > 6 nhưng 4² + 5² ≠ 6², nên tạo tam giác không vuông. Nhóm cuối có 3 + 4 = 7 nên không tạo thành tam giác.', followUp:'Định lí Pythagore đảo khác với định lí Pythagore thuận ở điểm nào?'},
  {topic, type:'short_answer', question:'Tam giác ABC cân tại A có AB = AC = 10 cm và BC = 12 cm. Đường cao AH cắt BC tại trung điểm H. Tính diện tích tam giác ABC theo cm². Chỉ nhập số.', figure:isoscelesTriangle,
    correct:'48', alternatives:[], answerKind:'number', explanation:'BH = BC/2 = 6 cm. Trong tam giác ABH vuông tại H, AH = √(10² − 6²) = 8 cm. Diện tích ABC bằng 12 × 8 ÷ 2 = 48 cm².', followUp:'Vì sao dựng đường cao giúp giải bài toán diện tích tam giác cân?'},
  {topic, type:'ordering', question:'Một người đi từ A về phía đông 60 m đến B, sau đó đi về phía bắc 80 m đến C. Sắp xếp các bước tìm khoảng cách theo đường thẳng giữa A và C.', figure:walkingRoute,
    items:['Tính AC² = 60² + 80² = 10000','Kết luận khoảng cách thẳng từ A tới C là 100 m','Xác định hai hướng vuông góc, nên tam giác ABC vuông tại B','Lấy căn bậc hai: AC = √10000 = 100 m'],
    correct:'3,1,4,2', explanation:'Hai hướng đông và bắc vuông góc nên có thể mô hình hóa bằng tam giác vuông tại B. Tính bình phương cạnh huyền, lấy căn rồi kết luận khoảng cách.', followUp:'Nếu người đó quay về A theo đường thẳng thì quãng đường ngắn hơn đường đã đi bao nhiêu mét?'},
];

export function ReviewTheory() {
  return <div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
        <h4 className="font-bold text-amber-900">Kiến thức cần cải thiện</h4>
        <p className="mt-1 text-sm text-slate-700">Chưa có kế hoạch ôn tập cá nhân hóa cho nhóm kiến thức này.</p>
      </div>
      <div className="rounded-xl border border-teal-200 bg-teal-50 p-3">
        <h4 className="font-bold text-teal-900">Kiến thức muốn nâng cao</h4>
        <p className="mt-1 text-sm text-slate-700">Chưa có kế hoạch luyện tập nâng cao theo sở thích học tập cá nhân.</p>
      </div>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">Ôn tập chung</h4>
      <p>Bộ câu hỏi dưới đây giúp bạn tự kiểm tra các kiến thức đã học ở 10 mục tiêu đầu. Hãy xem lại các điểm trọng tâm sau trước khi thực hiện.</p>
      <div className="overflow-hidden rounded-xl border border-indigo-100 text-sm">
        <div className="border-b border-indigo-100 bg-violet-50 p-3"><strong>Nhận biết tam giác vuông:</strong> cạnh huyền đối diện góc vuông. Cạnh kề và cạnh đối phụ thuộc vào góc nhọn đang xét.</div>
        <div className="border-b border-indigo-100 p-3"><strong>Hệ thức Pythagore:</strong> a² + b² = c², với a và b là hai cạnh góc vuông, c là cạnh huyền. Hệ thức cũng biểu diễn quan hệ diện tích ba hình vuông trên ba cạnh.</div>
        <div className="border-b border-indigo-100 bg-violet-50/50 p-3"><strong>Tính độ dài:</strong> c = √(a² + b²), a = √(c² − b²). Đổi cùng đơn vị, lấy căn không âm và làm tròn ở cuối nếu cần.</div>
        <div className="border-b border-indigo-100 p-3"><strong>Kiểm tra tam giác vuông:</strong> với c dài nhất, kiểm tra a + b &gt; c rồi so sánh a² + b² với c². Nếu bằng nhau, góc đối diện c bằng 90°.</div>
        <div className="bg-violet-50/50 p-3"><strong>Vận dụng:</strong> nhận ra bộ ba (3, 4, 5), (5, 12, 13) và các bội; dựng đoạn phụ trong hình học hoặc phác họa tam giác vuông từ đề thực tế.</div>
      </div>
    </div>
    <p className="rounded-xl border border-indigo-100 bg-slate-50 p-3 text-sm text-slate-700">Hãy làm bài theo khả năng của bạn. Nếu một câu chưa rõ, hãy hỏi trợ lý về kiến thức hoặc bước giải đang vướng.</p>
  </div>;
}

export function ReviewExerciseFigure({index}:{index:number}) {
  return <QuizDiagram figure={reviewExercises[index]?.figure}/>;
}
