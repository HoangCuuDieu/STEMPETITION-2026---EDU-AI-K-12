import { PythagoreTriangle } from './PythagoreHypotenuseContent';

const topic = 'Toán · Bộ ba Pythagore';

export const triplesExercises = [
  {topic, question:'Trong các nhóm số dưới đây, nhóm nào tạo thành một bộ ba Pythagore?', options:['6, 7, 9','13, 5, 12','4, 5, 6','10, 8, 5'], correct:'B',
    explanation:'Xét số lớn nhất của mỗi nhóm. Với 13, 5, 12, ta có 5² + 12² = 25 + 144 = 169 = 13². Các nhóm còn lại không thỏa mãn hệ thức.', followUp:'Vì sao cần xác định số lớn nhất trước khi kiểm tra?'},
  {topic, type:'true_false', question:'Nếu nhân cả ba số của bộ (5, 12, 13) với 3, ta được một bộ ba Pythagore mới.',
    correct:'true', explanation:'Bộ mới là (15, 36, 39). Ta có 15² + 36² = 225 + 1296 = 1521 = 39². Nhân cả ba số với cùng một số nguyên dương bảo toàn hệ thức.', followUp:'Vì sao phải nhân cả ba số với cùng một hệ số?'},
  {topic, type:'short_answer', question:'Tam giác ABC vuông tại A có AB = 14 cm và AC = 48 cm. Dựa vào bộ ba (7, 24, 25), tìm BC theo cm. Chỉ nhập số.',
    correct:'50', alternatives:[], answerKind:'number', explanation:'14 = 2 × 7 và 48 = 2 × 24. Cạnh huyền cũng gấp đôi 25, nên BC = 50 cm. Có thể kiểm tra 14² + 48² = 2500 = 50².', followUp:'Nếu hai cạnh góc vuông lần lượt dài 21 cm và 72 cm thì cạnh huyền dài bao nhiêu?'},
  {topic, type:'matching', question:'Ghép mỗi cặp số với số lớn nhất còn thiếu để tạo thành một bộ ba Pythagore.',
    items:['9 và 12','12 và 35','20 và 21'], targets:['29','15','37'], correct:'2,3,1',
    explanation:'9² + 12² = 225 = 15²; 12² + 35² = 1369 = 37²; 20² + 21² = 841 = 29².', followUp:'Làm thế nào để tìm số còn thiếu nếu chưa ghi nhớ bộ ba?'},
  {topic, type:'ordering', question:'Sắp xếp các bước kiểm tra nhóm số (25, 7, 24) có tạo thành bộ ba Pythagore không.',
    items:['So sánh 625 với 625','Xác định 25 là số lớn nhất; 7 và 24 là hai số còn lại','Kết luận (7, 24, 25) là một bộ ba Pythagore','Tính 7² + 24² = 625 và 25² = 625'],
    correct:'2,4,1,3', explanation:'Xác định số lớn nhất trước, tính tổng bình phương hai số nhỏ và bình phương số lớn nhất, so sánh rồi kết luận về bộ ba.', followUp:'Nếu tổng bình phương khác bình phương số lớn nhất thì có phải là bộ ba Pythagore không?'},
];

const commonTriples = [
  {numbers:[3,4,5], calculation:'9 + 16 = 25'},
  {numbers:[5,12,13], calculation:'25 + 144 = 169'},
  {numbers:[8,15,17], calculation:'64 + 225 = 289'},
  {numbers:[7,24,25], calculation:'49 + 576 = 625'},
];

export function TriplesTheory() {
  return <div className="space-y-5">
    <div className="space-y-3">
      <h4 className="font-bold">1. Bộ ba Pythagore là gì?</h4>
      <p>Trong hai mục tiêu trước, bạn đã tính độ dài cạnh của tam giác vuông. Có những trường hợp đặc biệt mà cả ba độ dài đều là số nguyên, chẳng hạn 3, 4, 5. Những bộ số này giúp tính nhẩm và kiểm tra kết quả nhanh hơn.</p>
      <div className="grid items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 sm:grid-cols-2">
        <PythagoreTriangle a={3} b={4} verticalLabel="3" horizontalLabel="4" hypotenuseLabel="5"/>
        <div className="space-y-2">
          <p><strong>Bộ ba Pythagore</strong> gồm ba số nguyên dương a, b, c thỏa mãn a² + b² = c², trong đó c là số lớn nhất.</p>
          <p className="rounded-lg bg-white p-3 text-center text-lg font-bold text-violet-800">3² + 4² = 5²</p>
          <p className="text-sm text-slate-600">Vì 9 + 16 = 25 nên (3, 4, 5) là một bộ ba Pythagore.</p>
        </div>
      </div>
      <p>Điều kiện số nguyên dương rất quan trọng. Chẳng hạn, ở mục tiêu 5, tam giác vuông có hai cạnh góc vuông dài 2 cm và 3 cm thì cạnh huyền dài √13 cm. Ba độ dài đó thỏa mãn hệ thức Pythagore, nhưng √13 không phải số nguyên nên chúng không tạo thành bộ ba Pythagore.</p>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">2. Một số bộ ba thường gặp</h4>
      <p>Bạn có thể ghi nhớ các bộ ba sau để tính nhanh, đồng thời dùng phép bình phương để kiểm tra khi cần.</p>
      <div className="overflow-x-auto rounded-xl border border-indigo-100">
        <table className="w-full text-left text-sm">
          <thead className="bg-violet-50 text-violet-900"><tr><th className="px-3 py-2">Bộ ba (a, b, c)</th><th className="px-3 py-2">Kiểm tra a² + b² = c²</th></tr></thead>
          <tbody className="divide-y divide-indigo-100">
            {commonTriples.map(({numbers,calculation})=><tr key={numbers.join(',')}><td className="px-3 py-2.5 font-semibold">({numbers.join(', ')})</td><td className="px-3 py-2.5">{calculation}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
    <div className="space-y-3">
      <h4 className="font-bold">3. Kiểm tra một nhóm ba số bất kỳ</h4>
      <p>Ví dụ, nhóm số (17, 8, 15) đang không được viết theo thứ tự tăng dần. Hãy thực hiện ba bước.</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Xác định số lớn nhất là 17, hai số còn lại là 8 và 15.</li>
        <li>Tính 8² + 15² = 64 + 225 = 289 và 17² = 289.</li>
        <li>Hai kết quả bằng nhau, nên (8, 15, 17) là một bộ ba Pythagore.</li>
      </ol>
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Ví dụ không thỏa mãn:</strong> Với (2, 3, 4), số lớn nhất là 4. Ta có 2² + 3² = 13, còn 4² = 16. Hai kết quả khác nhau nên đây không phải bộ ba Pythagore.</p>
    </div>
    <div className="space-y-3 rounded-xl border border-indigo-100 p-4">
      <h4 className="font-bold">4. Tạo bộ ba mới từ bộ ba đã biết</h4>
      <p>Nếu (a, b, c) là bộ ba Pythagore, nhân cả ba số với cùng một số nguyên dương k sẽ thu được bộ ba (ka, kb, kc), vì (ka)² + (kb)² = k²(a² + b²) = (kc)².</p>
      <div className="grid items-center gap-3 rounded-xl bg-violet-50 p-3 sm:grid-cols-2">
        <PythagoreTriangle a={6} b={8} verticalLabel="6" horizontalLabel="8" hypotenuseLabel="10"/>
        <div className="space-y-2">
          <p className="text-center font-bold text-violet-800">(3, 4, 5) × 2 → (6, 8, 10)</p>
          <p className="text-sm">Cả ba độ dài đều gấp đôi. Kiểm tra 6² + 8² = 36 + 64 = 100 = 10².</p>
        </div>
      </div>
      <p>Tương tự, từ (3, 4, 5) có thể tạo ra (9, 12, 15) và (12, 16, 20). Khi chỉ nhân một hoặc hai số, hệ thức không còn được bảo đảm.</p>
    </div>
    <div className="space-y-2 rounded-xl bg-violet-50 p-4">
      <h4 className="font-bold text-violet-900">Ví dụ vận dụng tính nhanh</h4>
      <p>Tam giác vuông có hai cạnh góc vuông dài 10 cm và 24 cm. Tìm cạnh huyền.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Nhận ra 10 = 2 × 5 và 24 = 2 × 12.</li>
        <li>Từ bộ ba (5, 12, 13), nhân cả ba số với 2 để được (10, 24, 26).</li>
        <li>Cạnh huyền dài 26 cm. Kiểm tra lại 100 + 576 = 676 = 26².</li>
      </ol>
      <p className="text-sm text-slate-700">Nếu không nhận ra một bộ ba quen thuộc, hãy áp dụng công thức đã học ở mục tiêu 5 hoặc 6.</p>
    </div>
    <p className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">Ở mục tiêu 8, bạn sẽ tìm hiểu định lí Pythagore đảo để dùng độ dài ba cạnh kiểm tra một tam giác có vuông hay không, kể cả khi các độ dài không phải số nguyên.</p>
  </div>;
}

export function TriplesExerciseFigure({index}:{index:number}) {
  if (index===2) return <PythagoreTriangle a={14} b={48} verticalLabel="14 cm" horizontalLabel="48 cm" hypotenuseLabel="BC = ?"/>;
  return null;
}
