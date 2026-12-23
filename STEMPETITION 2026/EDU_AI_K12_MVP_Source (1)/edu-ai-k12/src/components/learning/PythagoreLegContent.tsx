import { PythagoreTriangle } from './PythagoreHypotenuseContent';

const topic = 'Toán · Tính độ dài cạnh góc vuông';

export const legExercises = [
  {topic, question:'Tam giác ABC vuông tại A, có BC = 17 cm và AC = 15 cm. Tính AB.', options:['2 cm','8 cm','32 cm','64 cm'], correct:'B',
    explanation:'BC là cạnh huyền. AB² = BC² − AC² = 17² − 15² = 289 − 225 = 64. Suy ra AB = √64 = 8 cm.', followUp:'Vì sao phải lấy 17² trừ 15²?'},
  {topic, type:'true_false', question:'Có thể dựng một tam giác vuông với cạnh huyền dài 10 cm và một cạnh góc vuông dài 12 cm.',
    correct:'false', explanation:'Cạnh huyền phải dài hơn mỗi cạnh góc vuông. 10 cm nhỏ hơn 12 cm, nên không tồn tại tam giác vuông thỏa mãn dữ kiện này.', followUp:'Điều gì xảy ra nếu hai độ dài đã cho bằng nhau?'},
  {topic, type:'short_answer', question:'Tam giác PQR vuông tại R, có PQ = 130 cm và RP = 0,5 m. Tính RQ theo mét. Chỉ nhập số.',
    correct:'1,2', alternatives:[], answerKind:'number', explanation:'Đổi PQ = 1,3 m. RQ² = 1,3² − 0,5² = 1,69 − 0,25 = 1,44. Suy ra RQ = √1,44 = 1,2 m.', followUp:'Vì sao cần thống nhất đơn vị trước khi tính?'},
  {topic, type:'matching', question:'Ghép dữ kiện (cạnh huyền và một cạnh góc vuông) với độ dài chính xác của cạnh góc vuông còn lại.',
    items:['13 cm và 5 cm','7 cm và 4 cm','25 cm và 7 cm'], targets:['24 cm','12 cm','√33 cm'], correct:'2,3,1',
    explanation:'Lần lượt lấy √(169 − 25) = 12 cm, √(49 − 16) = √33 cm và √(625 − 49) = 24 cm.', followUp:'Làm tròn √33 cm đến hàng phần trăm như thế nào?'},
  {topic, type:'ordering', question:'Sắp xếp trình tự tính một cạnh góc vuông chưa biết.',
    items:['Lấy căn bậc hai không âm của hiệu','Xác định cạnh huyền và cạnh góc vuông đã biết, thống nhất đơn vị','Ghi kết quả và kiểm tra bằng hệ thức Pythagore','Tính bình phương cạnh huyền trừ bình phương cạnh góc vuông đã biết'],
    correct:'2,4,1,3', explanation:'Xác định đúng hai cạnh và thống nhất đơn vị, rồi lấy hiệu hai bình phương, lấy căn và kiểm tra kết quả.', followUp:'Làm thế nào để phân biệt khi nào dùng tổng và khi nào dùng hiệu?'},
];

export function LegTheory() {
  return <div className="space-y-5">
    <div className="space-y-3">
      <h4 className="font-bold">1. Từ tính cạnh huyền đến tìm cạnh góc vuông</h4>
      <p>Ở mục tiêu 5, bạn đã biết tính cạnh huyền từ hai cạnh góc vuông. Lần này, xét tình huống ngược lại: cạnh huyền dài 10 cm, một cạnh góc vuông dài 6 cm. Ta cần tìm cạnh góc vuông còn lại.</p>
      <div className="grid items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 sm:grid-cols-2">
        <PythagoreTriangle a={6} b={8} verticalLabel="6 cm" horizontalLabel="b = ?" hypotenuseLabel="10 cm" highlight="horizontal"/>
        <div className="space-y-2">
          <p>Từ c² = a² + b², trừ a² ở cả hai vế ta được b² = c² − a². Lấy căn bậc hai hai vế để tìm độ dài b.</p>
          <div className="space-y-1 rounded-lg bg-white p-3 text-center text-lg font-bold text-violet-800">
            <p>b = √(c² − a²)</p>
            <p>a = √(c² − b²)</p>
          </div>
          <p className="text-sm text-slate-600">Trong đó c là cạnh huyền, a và b là hai cạnh góc vuông. Với hình trên, b = √(100 − 36) = 8 cm.</p>
        </div>
      </div>
      <p>Phép trừ có thể hiểu theo mục tiêu 4. Nếu biết diện tích hình vuông trên cạnh huyền và diện tích hình vuông trên một cạnh góc vuông, hiệu của chúng chính là diện tích hình vuông trên cạnh còn lại.</p>
    </div>
    <div className="space-y-2 rounded-xl border border-indigo-100 p-4">
      <h4 className="font-bold">2. Ví dụ giải từng bước</h4>
      <p>Tam giác ABC vuông tại A, có BC = 15 cm và AC = 12 cm. Tính AB.</p>
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <PythagoreTriangle a={9} b={12} verticalLabel="AB = ?" horizontalLabel="12 cm" hypotenuseLabel="15 cm" highlight="vertical"/>
        <ol className="list-decimal space-y-2 pl-5">
          <li>BC đối diện góc vuông tại A nên là cạnh huyền, AB là cạnh góc vuông cần tìm.</li>
          <li>AB² + AC² = BC², suy ra AB² = BC² − AC².</li>
          <li>AB² = 15² − 12² = 225 − 144 = 81 cm².</li>
          <li>Vì AB &gt; 0 nên AB = √81 = 9 cm.</li>
        </ol>
      </div>
      <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>Kiểm tra:</strong> 9 cm nhỏ hơn 15 cm và 9² + 12² = 225 = 15², phù hợp với hệ thức Pythagore.</p>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">3. Kết quả dạng căn và làm tròn</h4>
      <p>Một tam giác vuông có cạnh huyền 9 cm và một cạnh góc vuông 4 cm. Gọi cạnh góc vuông còn lại là x.</p>
      <p>x² = 9² − 4² = 81 − 16 = 65, suy ra x = √65 cm. Đây là kết quả chính xác. Nếu yêu cầu làm tròn đến hàng phần trăm, x ≈ 8,06 cm.</p>
      <p className="text-sm text-slate-600">Cạnh góc vuông đã tìm được nhỏ hơn cạnh huyền 9 cm. Giữ nguyên giá trị căn trong các phép tính kế tiếp và chỉ làm tròn ở cuối bài.</p>
    </div>
    <div className="space-y-2 rounded-xl border border-indigo-100 p-4">
      <h4 className="font-bold">4. Khi dữ kiện khác đơn vị</h4>
      <p>Cạnh huyền của một tam giác vuông dài 2,5 m và một cạnh góc vuông dài 150 cm. Tính cạnh góc vuông còn lại theo mét.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Đổi 150 cm = 1,5 m.</li>
        <li>x² = 2,5² − 1,5² = 6,25 − 2,25 = 4 m².</li>
        <li>x = √4 = 2 m.</li>
      </ol>
    </div>
    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <h4 className="font-bold">Kiểm tra dữ kiện và tránh nhầm lẫn</h4>
      <ul className="list-disc space-y-1 pl-5">
        <li>Cạnh huyền phải lớn hơn cạnh góc vuông đã biết. Nếu bằng nhau, cạnh còn lại bằng 0 và không tạo thành tam giác. Nếu cạnh huyền ngắn hơn, hiệu hai bình phương sẽ âm.</li>
        <li>Tính hiệu hai bình phương trước khi lấy căn. Ví dụ √(10² − 6²) = 8, trong khi 10 − 6 = 4.</li>
        <li>Khi tìm cạnh huyền, dùng tổng hai bình phương. Khi tìm cạnh góc vuông, dùng bình phương cạnh huyền trừ bình phương cạnh góc vuông đã biết.</li>
      </ul>
      <p>Ở mục tiêu 7, bạn sẽ khám phá những bộ ba độ dài nguyên thường gặp trong tam giác vuông.</p>
    </div>
  </div>;
}

export function LegExerciseFigure({index}:{index:number}) {
  if (index===0) return <PythagoreTriangle a={8} b={15} verticalLabel="AB = ?" horizontalLabel="15 cm" hypotenuseLabel="17 cm" highlight="vertical"/>;
  if (index===2) return <PythagoreTriangle a={5} b={12} vertices={['R','P','Q']} verticalLabel="0,5 m" horizontalLabel="RQ = ?" hypotenuseLabel="130 cm" highlight="horizontal"/>;
  return null;
}
