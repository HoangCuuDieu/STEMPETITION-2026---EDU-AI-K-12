const topic = 'Toán · Định lí Pythagore';

export const theoremExercises = [
  {topic, question:'Tam giác ABC vuông tại A như hình. Hệ thức nào đúng?', options:['AB² = AC² + BC²','BC² = AB² + AC²','AC² = AB² + BC²','BC = AB + AC'], correct:'B',
    explanation:'BC đối diện góc vuông tại A, nên là cạnh huyền. Theo định lí Pythagore, BC² = AB² + AC².', followUp:'Vì sao BC là cạnh đứng một mình trong hệ thức?'},
  {topic, type:'true_false', question:'Trong mọi tam giác, bình phương cạnh dài nhất luôn bằng tổng bình phương hai cạnh còn lại.', correct:'false',
    explanation:'Định lí Pythagore được áp dụng cho tam giác vuông. Chẳng hạn tam giác đều cạnh 2 có 2² = 4 nhưng 2² + 2² = 8.', followUp:'Cần kiểm tra điều kiện gì trước khi dùng định lí Pythagore?'},
  {topic, type:'short_answer', question:'Tam giác vuông có hai cạnh góc vuông dài 5 cm và 12 cm. Bình phương độ dài cạnh huyền bằng bao nhiêu cm²? Chỉ nhập số.',
    correct:'169', alternatives:[], answerKind:'number', explanation:'Theo định lí Pythagore, c² = 5² + 12² = 25 + 144 = 169 cm².', followUp:'Nếu cần tính độ dài cạnh huyền thì bước tiếp theo là gì?'},
  {topic, type:'matching', question:'Tam giác vuông có độ dài ba cạnh 3 cm, 4 cm và 5 cm. Ghép mỗi bình phương với giá trị tương ứng.',
    items:['3²','4²','5²'], targets:['25','9','16'], correct:'2,3,1',
    explanation:'3² = 9, 4² = 16, 5² = 25. Số 25 bằng tổng 9 + 16, đúng với định lí Pythagore.', followUp:'Vì sao cần bình phương độ dài cạnh?'},
  {topic, type:'ordering', question:'Sắp xếp các bước để viết hệ thức Pythagore đúng cho một tam giác đã biết là tam giác vuông.',
    items:['Viết bình phương cạnh huyền bằng tổng bình phương hai cạnh góc vuông','Tìm đỉnh góc vuông trên hình','Gọi tên cạnh đối diện góc vuông là cạnh huyền','Xác định hai cạnh còn lại là hai cạnh góc vuông'], correct:'2,3,4,1',
    explanation:'Xác định góc vuông trước, rồi tìm cạnh huyền đối diện góc vuông. Hai cạnh còn lại là cạnh góc vuông. Sau đó viết đúng hệ thức.', followUp:'Nếu tam giác bị xoay, hệ thức có thay đổi không?'},
];

function TheoremTriangle({values=false}: {values?:boolean}) {
  return <svg viewBox="0 0 300 230" className="mx-auto h-auto w-full max-w-[310px]" role="img"
    aria-label={values?'Tam giác vuông tại A có AB bằng 3 cm, AC bằng 4 cm, BC bằng 5 cm':'Tam giác ABC vuông tại A, cạnh AB và AC là hai cạnh góc vuông, BC là cạnh huyền'}>
    <path d="M68 182 L68 62 L228 182 Z" fill="#f5f3ff" stroke="#c4b5fd" strokeWidth="1.5"/>
    <path d="M68 62 V182 H228" fill="none" stroke="#0d9488" strokeWidth="4" strokeLinecap="round"/>
    <path d="M68 62 L228 182" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round"/>
    <path d="M68 164 H86 V182" stroke="#475569" strokeWidth="2" fill="none"/>
    <g fill="#1e293b" fontSize="16" fontWeight="700">
      <text x="50" y="203">A</text><text x="49" y="53">B</text><text x="235" y="202">C</text>
    </g>
    {values ? <g fontSize="16" fontWeight="700">
      <text x="54" y="122" textAnchor="end" fill="#0f766e">3 cm</text>
      <text x="148" y="205" textAnchor="middle" fill="#0f766e">4 cm</text>
      <text x="161" y="110" textAnchor="middle" fill="#6d28d9" transform="rotate(36.87 161 110)">5 cm</text>
    </g> : <g fontSize="16" fontWeight="700">
      <text x="52" y="122" textAnchor="end" fill="#0f766e">a</text>
      <text x="148" y="205" textAnchor="middle" fill="#0f766e">b</text>
      <text x="161" y="110" textAnchor="middle" fill="#6d28d9">c</text>
    </g>}
  </svg>;
}

export function TheoremTheory() {
  return <div className="space-y-5">
    <div className="space-y-2">
      <h4 className="font-bold">1. Ôn lại cách xác định ba cạnh</h4>
      <p>Trước khi học định lí, hãy nhớ quy tắc ở mục tiêu 2. Trong tam giác ABC vuông tại A, AB và AC là hai cạnh góc vuông. Cạnh BC đối diện góc vuông, là cạnh huyền và cũng là cạnh dài nhất. Ta đặt độ dài AB = a, AC = b, BC = c.</p>
      <div className="grid items-center gap-2 rounded-xl bg-violet-50 p-3 sm:grid-cols-2">
        <TheoremTriangle/>
        <div className="space-y-2 text-sm"><p><strong className="text-teal-800">a, b</strong> là độ dài hai cạnh góc vuông.</p><p><strong className="text-violet-800">c</strong> là độ dài cạnh huyền.</p><p>Việc đổi tên các đỉnh hoặc xoay hình không làm thay đổi vai trò của cạnh huyền.</p></div>
      </div>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">2. Bình phương một độ dài</h4>
      <p>Bình phương một số nghĩa là nhân số đó với chính nó. Ví dụ 3² = 3 × 3 = 9. Nếu cạnh dài 3 cm, bình phương độ dài cạnh đó bằng 9 cm², cũng là diện tích hình vuông có cạnh 3 cm.</p>
    </div>
    <div className="space-y-3">
      <h4 className="font-bold">3. Phát biểu định lí Pythagore</h4>
      <p>Trong một tam giác vuông, bình phương độ dài cạnh huyền bằng tổng bình phương độ dài hai cạnh góc vuông.</p>
      <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-center">
        <p className="text-3xl font-extrabold tracking-wide text-violet-800">a² + b² = c²</p>
        <p className="mt-2 text-sm text-slate-600">Hai cạnh góc vuông ở vế trái, cạnh huyền ở vế phải.</p>
      </div>
      <p>Với hình ABC ở trên, ta viết <strong>AB² + AC² = BC²</strong>. Hệ thức này liên hệ bình phương độ dài các cạnh của tam giác vuông và là cơ sở để tìm một cạnh khi biết độ dài hai cạnh còn lại.</p>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm"><strong>Điều kiện áp dụng:</strong> phải biết tam giác là tam giác vuông. Khi chỉ biết độ dài ba cạnh, việc kiểm tra xem tam giác có vuông hay không thuộc định lí Pythagore đảo, sẽ học ở mục tiêu sau.</p>
    </div>
    <div className="space-y-3 rounded-xl bg-violet-50 p-4">
      <h4 className="font-bold text-violet-900">Ví dụ giải từng bước</h4>
      <p>Cho tam giác ABC vuông tại A, AB = 3 cm, AC = 4 cm và BC = 5 cm. Hãy viết hệ thức Pythagore và đối chiếu hai vế.</p>
      <TheoremTriangle values/>
      <ol className="list-decimal space-y-2 pl-5">
        <li><strong>Tìm cạnh huyền:</strong> BC đối diện góc vuông tại A, nên BC là cạnh huyền.</li>
        <li><strong>Viết hệ thức:</strong> AB² + AC² = BC².</li>
        <li><strong>Tính từng vế:</strong> 3² + 4² = 9 + 16 = 25 cm² và 5² = 25 cm².</li>
        <li>Hai vế bằng nhau, minh họa đúng hệ thức Pythagore.</li>
      </ol>
      <p className="text-sm text-slate-700">Lưu ý, 3 + 4 = 7 khác 5. Định lí liên hệ các bình phương. Ví dụ trên minh họa định lí cho một tam giác cụ thể. Mục tiêu tiếp theo sẽ khám phá ý nghĩa hình học của hệ thức bằng diện tích các hình vuông.</p>
    </div>
  </div>;
}

export function TheoremExerciseFigure({index}:{index:number}) {
  return index===0 ? <TheoremTriangle/> : null;
}
