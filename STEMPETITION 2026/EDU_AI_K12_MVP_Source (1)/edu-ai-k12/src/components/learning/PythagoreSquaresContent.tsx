import { useState } from 'react';

const topic = 'Toán · Diện tích và định lí Pythagore';
const colors = { a: '#0d9488', b: '#ea580c', c: '#7c3aed', triangle: '#f0f4ff' };

export const squaresExercises = [
  {topic, question:'Quan sát hình phía trên. Hai hình vuông dựng trên hai cạnh góc vuông có diện tích 9 cm² và 16 cm². Diện tích hình vuông dựng trên cạnh huyền là bao nhiêu?', options:['7 cm²','12 cm²','25 cm²','144 cm²'], correct:'C',
    explanation:'Theo định lí Pythagore, diện tích hình vuông cạnh huyền bằng tổng diện tích hai hình vuông cạnh góc vuông, tức 9 + 16 = 25 cm².', followUp:'Vì sao cộng hai diện tích thay vì cộng độ dài hai cạnh?'},
  {topic, type:'true_false', question:'Nếu hai hình vuông trên các cạnh góc vuông có diện tích 9 cm² và 16 cm², hình vuông trên cạnh huyền có diện tích 7 cm².',
    correct:'false', explanation:'Diện tích hình vuông trên cạnh huyền là tổng 9 + 16 = 25 cm². Hiệu 16 − 9 không cho diện tích hình vuông cạnh huyền.', followUp:'Khi nào cần dùng phép trừ trong hệ thức Pythagore?'},
  {topic, type:'short_answer', question:'Hai hình vuông dựng trên hai cạnh góc vuông có diện tích 36 cm² và 64 cm². Hình vuông dựng trên cạnh huyền có diện tích bằng bao nhiêu cm²? Chỉ nhập số.',
    correct:'100', alternatives:[], answerKind:'number', explanation:'Diện tích cần tìm bằng 36 + 64 = 100 cm².', followUp:'Diện tích hình vuông liên quan đến bình phương cạnh như thế nào?'},
  {topic, type:'matching', question:'Trong tam giác vuông có hai cạnh góc vuông dài 3 cm và 4 cm, ghép mỗi cạnh với diện tích hình vuông dựng trên cạnh đó.',
    items:['Cạnh góc vuông 3 cm','Cạnh góc vuông 4 cm','Cạnh huyền'], targets:['25 cm²','9 cm²','16 cm²'], correct:'2,3,1',
    explanation:'Hình vuông cạnh 3 cm có diện tích 9 cm². Hình vuông cạnh 4 cm có diện tích 16 cm². Hình vuông cạnh huyền có diện tích bằng 9 + 16 = 25 cm².', followUp:'Hình vuông trên cạnh nào có diện tích lớn nhất?'},
  {topic, type:'ordering', question:'Sắp xếp lập luận của phép ghép hình để chứng minh định lí Pythagore.',
    items:['So sánh phần diện tích còn lại của hai hình vuông lớn','Dùng bốn tam giác vuông bằng nhau trong mỗi cách ghép','Kết luận a² + b² = c²','Chuẩn bị hai hình vuông lớn có cùng kích thước a + b'],
    correct:'4,2,1,3', explanation:'Hai hình vuông lớn có cùng diện tích. Mỗi hình chứa bốn tam giác vuông bằng nhau, nên phần diện tích còn lại bằng nhau. Một phần có diện tích c², phần kia có diện tích a² + b².', followUp:'Vì sao bốn tam giác ở hai cách ghép có cùng tổng diện tích?'},
];

function TriangleSquares({a,b,reveal=true}:{a:number;b:number;reveal?:boolean}) {
  const total = a+b;
  const c2 = a*a+b*b;
  const labelSize = Math.min(a,b)*0.18;
  return <svg viewBox={`${-b-.65} ${-a-.65} ${total+b+1.3} ${total+a+1.3}`} className="mx-auto h-auto max-h-96 w-full max-w-md"
    role="img" aria-label={`Tam giác vuông có hai cạnh góc vuông dài ${a} và ${b}. Hai hình vuông tương ứng có diện tích ${a*a}, ${b*b}.${reveal?' Hình vuông cạnh huyền có diện tích '+c2+'.':''}`}>
    <g strokeWidth="0.055" strokeLinejoin="round">
      <rect x="0" y={-a} width={a} height={a} fill="#ccfbf1" stroke={colors.a}/>
      <rect x={-b} y="0" width={b} height={b} fill="#ffedd5" stroke={colors.b}/>
      <polygon points={`${a},0 0,${b} ${b},${total} ${total},${a}`} fill="#ede9fe" stroke={colors.c}/>
      <path d={`M0 0 L${a} 0 L0 ${b} Z`} fill="white" stroke="#334155"/>
      <path d="M0 .32 H.32 V0" fill="none" stroke="#334155"/>
    </g>
    <g fontSize={labelSize} textAnchor="middle" dominantBaseline="middle" fontWeight="700">
      <text x={a/2} y={-a/2} fill="#0f766e">{a}² = {a*a}</text>
      <text x={-b/2} y={b/2} fill="#c2410c">{b}² = {b*b}</text>
      <text x={total/2} y={total/2} fill="#6d28d9">{reveal?`c² = ${c2}`:'c² = ?'}</text>
    </g>
    <g fill="#334155" fontSize={Math.min(a,b)*0.16} fontWeight="600">
      <text x={a/2} y=".38" textAnchor="middle">a</text>
      <text x=".26" y={b/2} dominantBaseline="middle">b</text>
      <text x={a/2-.18} y={b/2-.26} textAnchor="middle">c</text>
    </g>
  </svg>;
}

function Dissection({a,b,layout}:{a:number;b:number;layout:'hypotenuse'|'legs'}) {
  const s=a+b;
  const first = layout==='hypotenuse';
  const triangles = first ? [
    `0,0 ${a},0 0,${b}`,
    `${a},0 ${s},0 ${s},${a}`,
    `${s},${a} ${s},${s} ${b},${s}`,
    `${b},${s} 0,${s} 0,${b}`,
  ] : [
    `${a},0 ${s},0 ${s},${a}`,
    `${a},0 ${a},${a} ${s},${a}`,
    `0,${a} ${a},${a} 0,${s}`,
    `${a},${a} ${a},${s} 0,${s}`,
  ];
  const fontSize=s/18;
  return <svg viewBox={`-.4 -.4 ${s+.8} ${s+.8}`} className="mx-auto w-full max-w-[255px]"
    role="img" aria-label={first?'Bốn tam giác bằng nhau bao quanh hình vuông cạnh huyền':'Bốn tam giác bằng nhau và hai hình vuông cạnh góc vuông'}>
    <rect width={s} height={s} fill="white" stroke="#334155" strokeWidth=".07"/>
    {!first && <>
      <rect width={a} height={a} fill="#ccfbf1" stroke={colors.a} strokeWidth=".05"/>
      <rect x={a} y={a} width={b} height={b} fill="#ffedd5" stroke={colors.b} strokeWidth=".05"/>
    </>}
    {first && <polygon points={`${a},0 ${s},${a} ${b},${s} 0,${b}`} fill="#ede9fe" stroke={colors.c} strokeWidth=".05"/>}
    {triangles.map((points,index)=><polygon key={index} points={points} fill={colors.triangle} stroke="#64748b" strokeWidth=".05" strokeLinejoin="round"/>)}
    <g textAnchor="middle" dominantBaseline="middle" fontSize={fontSize} fontWeight="700">
      {first ? <text x={s/2} y={s/2} fill="#6d28d9">c² = {a*a+b*b}</text> : <>
        <text x={a/2} y={a/2} fill="#0f766e">a² = {a*a}</text>
        <text x={a+b/2} y={a+b/2} fill="#c2410c">b² = {b*b}</text>
      </>}
    </g>
  </svg>;
}

export function SquaresTheory() {
  const [a,setA]=useState(3);
  const [b,setB]=useState(4);
  const c2=a*a+b*b;
  return <div className="space-y-5">
    <div className="space-y-2">
      <h4 className="font-bold">1. Từ độ dài cạnh đến diện tích</h4>
      <p>Ở mục tiêu trước, ta đã biết a² + b² = c² trong tam giác vuông. Bây giờ hãy tưởng tượng dựng ra phía ngoài mỗi cạnh một hình vuông có cạnh dài bằng cạnh tam giác tương ứng. Diện tích hình vuông bằng độ dài cạnh nhân với chính nó.</p>
      <p>Hai hình vuông trên hai cạnh góc vuông có diện tích a² và b². Hình vuông dựng trên cạnh huyền có diện tích c².</p>
      <div className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/60 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-teal-800">Cạnh a = {a} cm<input type="range" min="2" max="7" step="1" value={a} onChange={event=>setA(Number(event.target.value))} className="mt-2 block w-full accent-teal-600"/></label>
          <label className="text-sm font-semibold text-orange-800">Cạnh b = {b} cm<input type="range" min="2" max="7" step="1" value={b} onChange={event=>setB(Number(event.target.value))} className="mt-2 block w-full accent-orange-600"/></label>
        </div>
        <TriangleSquares a={a} b={b}/>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-lg bg-teal-100 p-2 text-teal-800"><strong className="block">{a*a} cm²</strong>Hình vuông cạnh a</div>
          <div className="rounded-lg bg-orange-100 p-2 text-orange-800"><strong className="block">{b*b} cm²</strong>Hình vuông cạnh b</div>
          <div className="rounded-lg bg-violet-100 p-2 text-violet-800"><strong className="block">{c2} cm²</strong>Hình vuông cạnh c</div>
        </div>
        <p className="text-center text-lg font-bold text-violet-800">{a*a} + {b*b} = {c2}</p>
        <p className="text-center text-sm text-slate-600">Thay đổi hai độ dài để quan sát diện tích ba hình vuông.</p>
      </div>
    </div>
    <div className="space-y-3">
      <h4 className="font-bold">2. Vì sao hai diện tích luôn bằng nhau?</h4>
      <p>Ta có thể chứng minh bằng cách ghép hình. Chọn bốn tam giác vuông bằng nhau, mỗi tam giác có hai cạnh góc vuông dài a, b và cạnh huyền c. Ghép chúng theo hai cách trong hai hình vuông lớn cùng có cạnh a + b.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <figure className="rounded-xl border border-indigo-100 p-3 text-center"><Dissection a={a} b={b} layout="hypotenuse"/><figcaption className="mt-2 text-sm"><strong>Cách ghép 1</strong><span className="block text-slate-600">Phần tím còn lại có diện tích c².</span></figcaption></figure>
        <figure className="rounded-xl border border-indigo-100 p-3 text-center"><Dissection a={a} b={b} layout="legs"/><figcaption className="mt-2 text-sm"><strong>Cách ghép 2</strong><span className="block text-slate-600">Hai ô còn lại có diện tích a² + b².</span></figcaption></figure>
      </div>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Hai hình vuông lớn có cùng cạnh a + b, nên cùng diện tích (a + b)².</li>
        <li>Trong mỗi cách ghép, bốn tam giác có cùng diện tích tổng cộng 4 × (a × b ÷ 2) = 2ab.</li>
        <li>Ở cách ghép 1, bốn cạnh của phần còn lại là các cạnh huyền nên cùng dài c. Hai góc nhọn của một tam giác vuông cộng lại bằng 90°, vì vậy phần còn lại có bốn góc vuông và là hình vuông cạnh c.</li>
        <li>Ở cách ghép 2, phần còn lại gồm hai hình vuông cạnh a và b.</li>
        <li>Trừ cùng diện tích bốn tam giác khỏi hai hình vuông lớn bằng nhau, ta được c² = a² + b².</li>
      </ol>
      <p className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm font-semibold text-teal-900">Kết luận: tổng diện tích hai hình vuông trên hai cạnh góc vuông bằng diện tích hình vuông trên cạnh huyền, với mọi tam giác vuông.</p>
    </div>
    <div className="space-y-2 rounded-xl bg-violet-50 p-4">
      <h4 className="font-bold text-violet-900">Ví dụ giải từng bước</h4>
      <p>Một tam giác vuông có hai cạnh góc vuông dài 6 cm và 8 cm. Tính diện tích hình vuông trên cạnh huyền.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Hình vuông cạnh 6 cm có diện tích 6² = 36 cm².</li>
        <li>Hình vuông cạnh 8 cm có diện tích 8² = 64 cm².</li>
        <li>Theo định lí, hình vuông trên cạnh huyền có diện tích 36 + 64 = 100 cm².</li>
      </ol>
      <p className="text-sm text-slate-700">Ở mục tiêu tiếp theo, ta sẽ học cách từ diện tích 100 cm² suy ra độ dài cạnh huyền.</p>
    </div>
  </div>;
}

export function SquaresExerciseFigure({index}:{index:number}) {
  return index===0 ? <TriangleSquares a={3} b={4} reveal={false}/> : null;
}
