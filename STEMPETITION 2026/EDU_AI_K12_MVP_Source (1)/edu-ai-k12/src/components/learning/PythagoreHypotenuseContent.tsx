const topic = 'Toán · Tính độ dài cạnh huyền';

export const hypotenuseExercises = [
  {topic, question:'Quan sát hình tam giác ABC vuông tại A, với AB = 5 cm và AC = 12 cm. Tính độ dài cạnh BC.', options:['7 cm','13 cm','169 cm','17 cm'], correct:'B',
    explanation:'BC² = AB² + AC² = 5² + 12² = 25 + 144 = 169 cm². Vì BC là độ dài dương nên BC = √169 = 13 cm.', followUp:'Vì sao 169 chưa phải là độ dài cạnh BC?'},
  {topic, type:'true_false', question:'Một tam giác vuông có hai cạnh góc vuông dài 8 cm và 15 cm. Lấy 8 + 15 = 23 cm sẽ tính được độ dài cạnh huyền.',
    correct:'false', explanation:'Phải cộng bình phương hai độ dài rồi lấy căn bậc hai. Cạnh huyền bằng √(64 + 225) = √289 = 17 cm.', followUp:'Vì sao không thể cộng trực tiếp độ dài hai cạnh góc vuông?'},
  {topic, type:'short_answer', question:'Tam giác PQR vuông tại R, có RP = 7 cm và RQ = 24 cm. Tính độ dài cạnh huyền PQ theo cm. Chỉ nhập số.',
    correct:'25', alternatives:[], answerKind:'number', explanation:'PQ² = RP² + RQ² = 7² + 24² = 49 + 576 = 625. Vì PQ > 0 nên PQ = √625 = 25 cm.', followUp:'Làm thế nào để kiểm tra kết quả 25 cm bằng hệ thức Pythagore?'},
  {topic, type:'matching', question:'Ghép mỗi cặp độ dài hai cạnh góc vuông với độ dài cạnh huyền tương ứng.',
    items:['9 cm và 12 cm','12 cm và 16 cm','1 cm và 2 cm'], targets:['20 cm','√5 cm','15 cm'], correct:'3,1,2',
    explanation:'Lần lượt tính √(81 + 144) = 15 cm, √(144 + 256) = 20 cm và √(1 + 4) = √5 cm.', followUp:'Tại sao có cạnh huyền không biểu diễn được bằng một số nguyên?'},
  {topic, type:'ordering', question:'Sắp xếp các bước tính độ dài cạnh huyền khi biết hai cạnh góc vuông.',
    items:['Lấy căn bậc hai không âm của tổng','Viết cùng đơn vị và xác định hai cạnh đã biết','Kết luận độ dài, ghi đơn vị và kiểm tra kết quả','Tính tổng bình phương hai cạnh góc vuông'],
    correct:'2,4,1,3', explanation:'Trước hết phải thống nhất đơn vị và xác định dữ kiện. Sau đó cộng hai bình phương, lấy căn bậc hai rồi kết luận độ dài với đơn vị phù hợp.', followUp:'Điều gì xảy ra nếu hai cạnh có đơn vị khác nhau mà chưa đổi đơn vị?'},
  {topic, type:'short_answer', question:'Tam giác vuông có hai cạnh góc vuông dài 5 cm và 7 cm. Tính cạnh huyền theo cm, làm tròn đến hàng phần trăm. Chỉ nhập số.',
    correct:'8,60', alternatives:[], answerKind:'number', explanation:'Cạnh huyền bằng √(25 + 49) = √74 cm ≈ 8,602325 cm, làm tròn đến hàng phần trăm được 8,60 cm.', followUp:'Khi nào nên giữ đáp án dưới dạng căn bậc hai?'},
  {topic, question:'Hai cạnh góc vuông lần lượt dài 0,9 m và 120 cm. Cạnh huyền dài bao nhiêu mét?', options:['1,05 m','2,10 m','150 m','1,50 m'], correct:'D',
    explanation:'Đổi 120 cm = 1,2 m. Cạnh huyền bằng √(0,9² + 1,2²) = √(0,81 + 1,44) = √2,25 = 1,5 m.', followUp:'Vì sao cần đổi 120 cm sang mét trước khi tính?'},
];

export function PythagoreTriangle({a,b,verticalLabel,horizontalLabel,hypotenuseLabel,vertices = ['A','B','C'],highlight='hypotenuse'}:{
  a:number; b:number; verticalLabel:string; horizontalLabel:string; hypotenuseLabel:string; vertices?:string[];
  highlight?:'vertical'|'horizontal'|'hypotenuse';
}) {
  const scale = 142/Math.max(a,b);
  const x=72, y=172, top=y-a*scale, right=x+b*scale;
  return <svg viewBox="0 0 310 216" className="mx-auto h-auto w-full max-w-[310px]" role="img"
    aria-label={`Tam giác ${vertices.join('')} vuông tại ${vertices[0]}, hai cạnh góc vuông ${verticalLabel} và ${horizontalLabel}, cạnh huyền ${hypotenuseLabel}`}>
    <path d={`M${x} ${y} V${top} L${right} ${y} Z`} fill="#f5f3ff" stroke="#64748b" strokeWidth="2" strokeLinejoin="round"/>
    <path d={highlight==='vertical'?`M${x} ${top} V${y}`:highlight==='horizontal'?`M${x} ${y} H${right}`:`M${x} ${top} L${right} ${y}`} stroke="#7c3aed" strokeWidth="3" strokeLinecap="round"/>
    <path d={`M${x} ${y-13} h13 v13`} fill="none" stroke="#475569" strokeWidth="1.8"/>
    <g fontSize="14" fontWeight="600" fill="#334155">
      <text x={x-7} y={top-9} textAnchor="end">{vertices[1]}</text>
      <text x={x-7} y={y+17} textAnchor="end">{vertices[0]}</text>
      <text x={right+7} y={y+17}>{vertices[2]}</text>
      <text x={x-9} y={(top+y)/2} textAnchor="end" dominantBaseline="middle" fill={highlight==='vertical'?'#6d28d9':undefined}>{verticalLabel}</text>
      <text x={(x+right)/2} y={y+20} textAnchor="middle" fill={highlight==='horizontal'?'#6d28d9':undefined}>{horizontalLabel}</text>
      <text x={(x+right)/2+15} y={(top+y)/2-14} textAnchor="middle" fill={highlight==='hypotenuse'?'#6d28d9':undefined}>{hypotenuseLabel}</text>
    </g>
  </svg>;
}

export function HypotenuseTheory() {
  return <div className="space-y-5">
    <div className="space-y-3">
      <h4 className="font-bold">1. Từ bình phương đến độ dài cạnh huyền</h4>
      <p>Ở mục tiêu 4, ta tính được diện tích hình vuông trên cạnh huyền là 100 cm² khi hai cạnh góc vuông dài 6 cm và 8 cm. Vậy cạnh của hình vuông đó dài bao nhiêu?</p>
      <p>Vì 10² = 100 và độ dài luôn dương, cạnh huyền dài 10 cm. Phép lấy căn bậc hai không âm (kí hiệu √) giúp ta tìm lại độ dài từ bình phương của nó.</p>
      <div className="grid items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 sm:grid-cols-2">
        <PythagoreTriangle a={6} b={8} verticalLabel="6 cm" horizontalLabel="8 cm" hypotenuseLabel="c = ?"/>
        <div className="space-y-2">
          <p>Với hai cạnh góc vuông a, b và cạnh huyền c, ta có c² = a² + b².</p>
          <p className="rounded-lg bg-white px-3 py-3 text-center text-xl font-bold text-violet-800">c = √(a² + b²)</p>
          <p className="text-sm text-slate-600">Lấy căn của toàn bộ tổng, vì vậy phải tính a² + b² trước.</p>
        </div>
      </div>
    </div>
    <div className="space-y-2 rounded-xl border border-indigo-100 p-4">
      <h4 className="font-bold">2. Ví dụ có độ dài nguyên</h4>
      <p>Tam giác ABC vuông tại A, có AB = 9 cm và AC = 12 cm. Tính BC.</p>
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <PythagoreTriangle a={9} b={12} verticalLabel="9 cm" horizontalLabel="12 cm" hypotenuseLabel="BC = ?"/>
        <ol className="list-decimal space-y-2 pl-5">
          <li>BC là cạnh huyền, AB và AC là hai cạnh góc vuông.</li>
          <li>BC² = 9² + 12² = 81 + 144 = 225 cm².</li>
          <li>BC = √225 = 15 cm vì 15² = 225 và BC &gt; 0.</li>
        </ol>
      </div>
      <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>Kiểm tra:</strong> 15 lớn hơn cả 9 và 12, đồng thời 15² = 9² + 12². Kết quả phù hợp.</p>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">3. Nếu căn bậc hai không phải số nguyên thì sao?</h4>
      <p>Cho tam giác vuông có hai cạnh góc vuông dài 2 cm và 3 cm. Khi đó c² = 2² + 3² = 13, suy ra c = √13 cm.</p>
      <p>13 nằm giữa 3² = 9 và 4² = 16, nên cạnh huyền nằm giữa 3 cm và 4 cm. Giá trị chính xác là √13 cm. Nếu đề yêu cầu làm tròn đến hàng phần trăm, dùng máy tính để được c ≈ 3,61 cm.</p>
      <div className="rounded-xl bg-violet-50 p-3 text-sm text-violet-900"><strong>Ghi nhớ:</strong> Giữ dạng căn nếu đề yêu cầu kết quả chính xác. Nếu cần làm tròn, hãy thực hiện ở bước cuối và dùng dấu ≈.</div>
    </div>
    <div className="space-y-2 rounded-xl border border-indigo-100 p-4">
      <h4 className="font-bold">4. Khi hai cạnh có đơn vị khác nhau</h4>
      <p>Cho tam giác vuông có hai cạnh góc vuông dài 30 cm và 0,4 m. Tính cạnh huyền theo mét.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Đổi 30 cm = 0,3 m.</li>
        <li>c² = 0,3² + 0,4² = 0,09 + 0,16 = 0,25 m².</li>
        <li>c = √0,25 = 0,5 m.</li>
      </ol>
      <p className="text-sm text-slate-600">Cùng một đơn vị giúp các phép tính bình phương và cộng có ý nghĩa. Sau khi lấy căn, đơn vị trở về đơn vị độ dài.</p>
    </div>
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <strong>Tránh nhầm lẫn:</strong> Cạnh huyền dài √(a² + b²), không phải a + b hay a² + b². Kết quả phải lớn hơn mỗi cạnh góc vuông và nhỏ hơn tổng hai cạnh ấy. Trong mục tiêu 6, ta sẽ dùng hệ thức theo chiều ngược lại để tìm một cạnh góc vuông.
    </div>
  </div>;
}

export function HypotenuseExerciseFigure({index}:{index:number}) {
  if (index===0) return <PythagoreTriangle a={5} b={12} verticalLabel="5 cm" horizontalLabel="12 cm" hypotenuseLabel="BC = ?"/>;
  if (index===2) return <PythagoreTriangle a={7} b={24} vertices={['R','P','Q']} verticalLabel="7 cm" horizontalLabel="24 cm" hypotenuseLabel="PQ = ?"/>;
  if (index===5) return <PythagoreTriangle a={5} b={7} verticalLabel="5 cm" horizontalLabel="7 cm" hypotenuseLabel="c = ?"/>;
  if (index===6) return <PythagoreTriangle a={9} b={12} verticalLabel="0,9 m" horizontalLabel="120 cm" hypotenuseLabel="c = ?"/>;
  return null;
}
