import { QuizDiagram, type Diagram } from '../assistant/QuizDiagram';

const topic = 'Toán · Luyện tập hình học';

const rectangleDiagonal = {
  kind:'diagram', caption:'Hình chữ nhật ABCD, đường chéo AC.',
  points:[{id:'A',x:15,y:75,label:'A'},{id:'B',x:90,y:75,label:'B'},{id:'C',x:90,y:35,label:'C'},{id:'D',x:15,y:35,label:'D'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'D'},{from:'D',to:'A'},{from:'A',to:'C'}],
  rightAngles:[{vertex:'B',from:'A',to:'C'}],
  labels:[{x:52,y:83,text:'15 cm'},{x:97,y:55,text:'8 cm'},{x:53,y:50,text:'?'}],
} satisfies Diagram;

const rectanglePerimeter = {
  kind:'diagram', caption:'Hình chữ nhật ABCD, biết một cạnh và đường chéo.',
  points:[{id:'A',x:15,y:65,label:'A'},{id:'B',x:87,y:65,label:'B'},{id:'C',x:87,y:44,label:'C'},{id:'D',x:15,y:44,label:'D'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'D'},{from:'D',to:'A'},{from:'A',to:'C'}],
  rightAngles:[{vertex:'B',from:'A',to:'C'}],
  labels:[{x:51,y:73,text:'24 cm'},{x:51,y:51,text:'25 cm'}],
} satisfies Diagram;

const isoscelesTriangle = {
  kind:'diagram', caption:'Tam giác ABC cân tại A.',
  points:[{id:'A',x:50,y:25,label:'A'},{id:'B',x:18,y:85,label:'B'},{id:'C',x:82,y:85,label:'C'}],
  segments:[{from:'A',to:'B'},{from:'A',to:'C'},{from:'B',to:'C'}],
  labels:[{x:25,y:53,text:'17 cm'},{x:75,y:53,text:'17 cm'},{x:50,y:93,text:'16 cm'}],
} satisfies Diagram;

const rhombus = {
  kind:'diagram', caption:'Hình thoi ABCD, hai đường chéo cắt nhau tại O.',
  points:[{id:'A',x:50,y:14,label:'A'},{id:'B',x:65,y:50,label:'B'},{id:'C',x:50,y:86,label:'C'},{id:'D',x:35,y:50,label:'D'},{id:'O',x:50,y:50,label:'O'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'D'},{from:'D',to:'A'},{from:'A',to:'C'},{from:'B',to:'D'}],
  rightAngles:[{vertex:'O',from:'A',to:'B'}],
  labels:[{x:18,y:44,text:'BD = 10 cm'},{x:79,y:25,text:'AC = 24 cm'}],
} satisfies Diagram;

const trapezoid = {
  kind:'diagram', caption:'Hình thang vuông ABCD có hai đáy AB và CD.',
  points:[{id:'A',x:12,y:78,label:'A'},{id:'B',x:80,y:78,label:'B'},{id:'C',x:44,y:30,label:'C'},{id:'D',x:12,y:30,label:'D'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'D'},{from:'D',to:'A'}],
  rightAngles:[{vertex:'A',from:'D',to:'B'},{vertex:'D',from:'A',to:'C'}],
  labels:[{x:46,y:86,text:'17 cm'},{x:28,y:23,text:'8 cm'},{x:4,y:54,text:'12 cm'}],
} satisfies Diagram;

const triangleWithHeight = {
  kind:'diagram', caption:'Tam giác ABC có đường cao AH, H nằm trên BC.',
  points:[{id:'A',x:40,y:34,label:'A'},{id:'B',x:20,y:82,label:'B'},{id:'C',x:76,y:82,label:'C'},{id:'H',x:40,y:82,label:'H'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'A'},{from:'A',to:'H'}],
  rightAngles:[{vertex:'H',from:'A',to:'C'}],
  labels:[{x:24,y:56,text:'13 cm'},{x:65,y:56,text:'15 cm'},{x:40,y:60,text:'12 cm'}],
} satisfies Diagram;

const rectangleWithPoint = {
  kind:'diagram', caption:'Điểm M thuộc cạnh AB của hình chữ nhật ABCD.',
  points:[{id:'A',x:15,y:78,label:'A'},{id:'B',x:85,y:78,label:'B'},{id:'C',x:85,y:18,label:'C'},{id:'D',x:15,y:18,label:'D'},{id:'M',x:40,y:78,label:'M'}],
  segments:[{from:'A',to:'B'},{from:'B',to:'C'},{from:'C',to:'D'},{from:'D',to:'A'},{from:'D',to:'M'},{from:'M',to:'C'}],
  rightAngles:[{vertex:'A',from:'D',to:'M'},{vertex:'B',from:'M',to:'C'}],
  labels:[{x:27,y:85,text:'5 cm'},{x:62,y:85,text:'9 cm'},{x:25,y:43,text:'13 cm'},{x:66,y:45,text:'?'}],
} satisfies Diagram;

export const geometryExercises = [
  {topic, type:'short_answer', question:'Hình chữ nhật ABCD có AB = 15 cm và BC = 8 cm. Tính độ dài đường chéo AC theo cm. Chỉ nhập số.',
    figure:rectangleDiagonal, correct:'17', alternatives:[], answerKind:'number',
    explanation:'Tam giác ABC vuông tại B. Áp dụng định lí Pythagore, AC² = AB² + BC² = 225 + 64 = 289. Vậy AC = √289 = 17 cm.', followUp:'Vì sao hai đường chéo của hình chữ nhật có cùng độ dài?'},
  {topic, type:'short_answer', question:'Hình chữ nhật ABCD có AB = 24 cm, đường chéo AC = 25 cm. Hãy tìm chu vi của hình chữ nhật theo cm. Chỉ nhập số.',
    figure:rectanglePerimeter, correct:'62', alternatives:[], answerKind:'number',
    explanation:'Tam giác ABC vuông tại B nên BC² = AC² − AB² = 625 − 576 = 49. Vậy BC = 7 cm. Chu vi hình chữ nhật là 2 × (24 + 7) = 62 cm.', followUp:'Vì sao cần tìm BC trước khi tính chu vi?'},
  {topic, type:'short_answer', question:'Tam giác ABC cân tại A có AB = AC = 17 cm và BC = 16 cm. Biết đường cao từ đỉnh A đi qua trung điểm của BC. Tính diện tích tam giác ABC theo cm². Chỉ nhập số.',
    figure:isoscelesTriangle, correct:'120', alternatives:[], answerKind:'number',
    explanation:'Kẻ AH vuông góc BC tại H. Vì ABC cân tại A nên BH = HC = 8 cm. Trong tam giác ABH vuông tại H, AH² = 17² − 8² = 225, do đó AH = 15 cm. Diện tích ABC bằng 16 × 15 ÷ 2 = 120 cm².', followUp:'Vì sao chỉ dùng một nửa độ dài BC khi tính đường cao?'},
  {topic, question:'Hình thoi ABCD có hai đường chéo AC = 24 cm và BD = 10 cm. Hai đường chéo vuông góc và cắt nhau tại trung điểm O của mỗi đường. Biểu thức nào dùng để tính chu vi hình thoi?',
    figure:rhombus, options:['4 × √(24² + 10²)','2 × (24 + 10)','4 × √(12² + 5²)','√(12² + 5²)'], correct:'C',
    explanation:'AO = AC ÷ 2 = 12 cm, BO = BD ÷ 2 = 5 cm. Tam giác AOB vuông tại O, nên AB = √(144 + 25) = 13 cm. Hình thoi có bốn cạnh bằng nhau, chu vi bằng 4 × 13 = 52 cm.', followUp:'Nếu đã biết độ dài hai đường chéo, làm thế nào tìm được diện tích hình thoi?'},
  {topic, type:'short_answer', question:'Hình thang vuông ABCD có AB ∥ CD, AD vuông góc với hai đáy, AB = 17 cm, CD = 8 cm và AD = 12 cm. Tính chu vi hình thang theo cm. Chỉ nhập số.',
    figure:trapezoid, correct:'52', alternatives:[], answerKind:'number',
    explanation:'Kẻ CH vuông góc AB tại H. Vì AHCD là hình chữ nhật nên AH = CD = 8 cm và CH = AD = 12 cm. Suy ra BH = 17 − 8 = 9 cm. Tam giác BCH vuông tại H cho BC = √(9² + 12²) = 15 cm. Chu vi bằng 17 + 8 + 12 + 15 = 52 cm.', followUp:'Vì sao cần kẻ thêm đoạn CH để tính cạnh bên BC?'},
  {topic, type:'short_answer', question:'Tam giác ABC có đường cao AH, H nằm giữa B và C. Biết AB = 13 cm, AC = 15 cm, AH = 12 cm. Tính diện tích tam giác ABC theo cm². Chỉ nhập số.',
    figure:triangleWithHeight, correct:'84', alternatives:[], answerKind:'number',
    explanation:'Trong tam giác ABH vuông tại H, BH = √(13² − 12²) = 5 cm. Trong tam giác ACH vuông tại H, HC = √(15² − 12²) = 9 cm. Do H nằm giữa B và C, BC = 5 + 9 = 14 cm. Diện tích ABC bằng 14 × 12 ÷ 2 = 84 cm².', followUp:'Nếu H nằm ngoài đoạn BC, cách tính BC thay đổi như thế nào?'},
  {topic, type:'short_answer', question:'Cho hình chữ nhật ABCD và điểm M nằm trên AB. Biết AM = 5 cm, MB = 9 cm và MD = 13 cm. Tính độ dài đoạn MC theo cm. Chỉ nhập số.',
    figure:rectangleWithPoint, correct:'15', alternatives:[], answerKind:'number',
    explanation:'Tam giác AMD vuông tại A, nên AD = √(13² − 5²) = 12 cm. Vì ABCD là hình chữ nhật nên BC = AD = 12 cm. Trong tam giác MBC vuông tại B, MC = √(9² + 12²) = 15 cm.', followUp:'Tại sao phải dùng định lí Pythagore hai lần trong bài toán này?'},
];

export function GeometryTheory() {
  return <div className="space-y-3">
    <p>Với tam giác vuông có cạnh huyền c và hai cạnh góc vuông a, b, hãy nhớ các hệ thức sau.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-xl bg-violet-50 p-3"><strong className="text-sm text-violet-900">Tìm cạnh huyền</strong><p className="mt-1 font-bold">c = √(a² + b²)</p></div>
      <div className="rounded-xl bg-violet-50 p-3"><strong className="text-sm text-violet-900">Tìm cạnh góc vuông</strong><p className="mt-1 font-bold">a = √(c² − b²)</p></div>
      <div className="rounded-xl border border-indigo-100 p-3"><strong className="text-sm">Kiểm tra tam giác vuông</strong><p className="mt-1 text-sm">Với c dài nhất, nếu tam giác có a² + b² = c² thì góc đối diện c là góc vuông.</p></div>
      <div className="rounded-xl border border-indigo-100 p-3"><strong className="text-sm">Bộ ba thường gặp</strong><p className="mt-1 text-sm">(3, 4, 5), (5, 12, 13), (8, 15, 17) và các bội của chúng.</p></div>
    </div>
    <p className="text-sm"><strong>Công thức hình học:</strong> Chu vi hình chữ nhật bằng 2 × (chiều dài + chiều rộng), chu vi hình thoi bằng 4 × cạnh, diện tích tam giác bằng đáy × chiều cao ÷ 2.</p>
    <p className="text-sm"><strong>Phương pháp:</strong> Tìm hoặc dựng tam giác vuông từ hình đã cho, tính đoạn thẳng cần thiết rồi dùng công thức chu vi hoặc diện tích. Nhớ đổi về cùng đơn vị trước khi tính.</p>
    <p className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">Hãy trình bày cách dựng hình và phép tính trên giấy trước khi nhập đáp số. Nếu cần, sử dụng mục Chấm bài để nhận nhận xét về lời giải hoặc đặt câu hỏi cho Trợ lý AI.</p>
  </div>;
}

export function GeometryExerciseFigure({index}:{index:number}) {
  return <QuizDiagram figure={geometryExercises[index]?.figure}/>;
}
