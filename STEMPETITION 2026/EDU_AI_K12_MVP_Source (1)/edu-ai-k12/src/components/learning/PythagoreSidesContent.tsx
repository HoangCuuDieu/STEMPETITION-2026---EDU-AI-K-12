import { useState } from 'react';

const topic = 'Toán · Cạnh của tam giác vuông';

export const sidesExercises = [
  {topic, question:'Tam giác ABC vuông tại A như hình. Cạnh nào là cạnh huyền?', options:['AB','AC','BC','Cả AB và AC'], correct:'C',
    explanation:'Cạnh huyền là cạnh đối diện góc vuông tại A, tức BC. Đây cũng là cạnh dài nhất.', followUp:'Vì sao cạnh huyền luôn dài nhất?'},
  {topic, type:'true_false', question:'Trong tam giác ABC vuông tại A, khi đổi góc đang xét từ B sang C, cạnh huyền vẫn là BC.',
    correct:'true', explanation:'Cạnh huyền được xác định bởi góc vuông tại A. Đổi góc nhọn chỉ làm cạnh kề và cạnh đối đổi vai trò.', followUp:'Cạnh kề và cạnh đối đổi như thế nào khi đổi góc?'},
  {topic, type:'short_answer', question:'Cho tam giác DEF vuông tại E như hình. Xét góc D, hãy nhập tên cạnh đối (hai chữ cái).',
    correct:'EF', alternatives:['FE','ef','fe','Ef','Fe','eF','fE'], answerKind:'text',
    explanation:'Xét góc D, cạnh đối là cạnh không đi qua D, tức EF. DF là cạnh huyền, DE là cạnh kề.', followUp:'Nếu xét góc F thì EF là cạnh gì?'},
  {topic, type:'matching', question:'Cho tam giác ABC vuông tại A. Xét góc C, ghép mỗi cạnh với vai trò của nó.',
    items:['AB','AC','BC'], targets:['Cạnh huyền','Cạnh đối','Cạnh kề'], correct:'2,3,1',
    explanation:'BC đối diện góc vuông nên là cạnh huyền. AC là cạnh góc vuông chứa C nên là cạnh kề, còn AB nằm đối diện C nên là cạnh đối.', followUp:'Nếu xét góc B, AC đóng vai trò gì?'},
  {topic, type:'ordering', question:'Sắp xếp các bước để tìm đúng cạnh huyền, cạnh kề và cạnh đối trong một tam giác vuông.',
    items:['Xác định cạnh kề đi qua góc nhọn đang xét','Xác định đỉnh góc vuông','Cạnh góc vuông còn lại là cạnh đối','Tìm cạnh đối diện góc vuông, tức cạnh huyền'],
    correct:'2,4,1,3', explanation:'Tìm góc vuông và cạnh huyền trước. Trong hai cạnh góc vuông, cạnh chứa đỉnh góc nhọn đang xét là cạnh kề; cạnh còn lại là cạnh đối.', followUp:'Tại sao cần tìm cạnh huyền trước?'},
];

function SideTriangle({letters=['A','B','C'], angle, showRoles=false, rotated=false}:{
  letters?:string[]; angle?:1|2; showRoles?:boolean; rotated?:boolean;
}) {
  const [right, upper, lower] = letters;
  const adjacent = angle === 1 ? right+upper : right+lower;
  const opposite = angle === 1 ? right+lower : right+upper;
  const labels = {
    vertical:showRoles ? (angle===1?'Cạnh kề':'Cạnh đối') : '',
    horizontal:showRoles ? (angle===1?'Cạnh đối':'Cạnh kề') : '',
  };
  return <figure className="mx-auto w-full max-w-sm">
    <svg viewBox="0 0 320 220" className="h-auto w-full" role="img"
      aria-label={`Tam giác ${letters.join('')} vuông tại ${right}${angle ? ', đang xét góc '+letters[angle] : ''}${showRoles ? ', cạnh huyền '+upper+lower+', cạnh kề '+adjacent+', cạnh đối '+opposite : ''}`}>
      <g transform={rotated?'rotate(-20 160 110)':undefined}>
        <path d="M80 163 L80 42 L258 163 Z" fill="#f5f3ff" stroke="#c4b5fd" strokeWidth="1.5"/>
        <path d="M80 42L258 163" stroke={showRoles?'#7c3aed':'#6d28d9'} strokeWidth="3.5" strokeLinecap="round"/>
        <path d="M80 42V163" stroke={showRoles?(angle===1?'#0d9488':'#ea580c'):'#6d28d9'} strokeWidth="3.5" strokeLinecap="round"/>
        <path d="M80 163H258" stroke={showRoles?(angle===1?'#ea580c':'#0d9488'):'#6d28d9'} strokeWidth="3.5" strokeLinecap="round"/>
        <path d="M80 145H98V163" stroke="#6d28d9" fill="none" strokeWidth="2"/>
        {angle===1&&<path d="M80 68 A26 26 0 0 0 101.5 56.6" stroke="#c2410c" strokeWidth="2" fill="none"/>}
        {angle===2&&<path d="M230 163 A28 28 0 0 1 234.9 147.3" stroke="#c2410c" strokeWidth="2" fill="none"/>}
        <g fill="#1e293b" fontSize="16" fontWeight="700"><text x="63" y="185">{right}</text><text x="63" y="34">{upper}</text><text x="264" y="181">{lower}</text></g>
        {showRoles&&<g fontSize="12.5" fontWeight="600">
          <text x="168" y="92" fill="#6d28d9" textAnchor="middle" transform="rotate(34 168 92)">Cạnh huyền</text>
          <text x="69" y="105" fill={angle===1?'#0f766e':'#c2410c'} textAnchor="middle" transform="rotate(-90 69 105)">{labels.vertical}</text>
          <text x="169" y="183" fill={angle===1?'#c2410c':'#0f766e'} textAnchor="middle">{labels.horizontal}</text>
        </g>}
        {angle&&<text x={angle===1?111:224} y={angle===1?58:141} fontSize="12" fontWeight="700" fill="#c2410c">θ</text>}
      </g>
    </svg>
  </figure>;
}

export function SidesTheory() {
  const [angle,setAngle] = useState<1|2>(1);
  return <div className="space-y-5">
    <div className="space-y-2">
      <h4 className="font-bold">1. Tìm góc vuông trước</h4>
      <p>Ở mục tiêu trước, bạn đã biết tam giác vuông có một góc bằng 90°. Trong hình, tam giác ABC vuông tại A. Hai cạnh AB và AC gặp nhau tại A và tạo thành góc vuông, nên được gọi chung là <strong>hai cạnh góc vuông</strong>.</p>
      <p><strong>Cạnh huyền</strong> là cạnh nằm đối diện góc vuông, không đi qua đỉnh A. Vì 90° là góc lớn nhất trong tam giác vuông và cạnh đối diện góc lớn hơn thì dài hơn, cạnh BC là cạnh dài nhất.</p>
      <div className="grid items-center gap-2 rounded-xl bg-violet-50 p-3 sm:grid-cols-2">
        <SideTriangle/>
        <div className="space-y-2 text-sm"><p><strong className="text-violet-800">BC</strong> là cạnh huyền.</p><p><strong>AB và AC</strong> là hai cạnh góc vuông.</p><p>Vị trí ngang, dọc hay nghiêng của hình không thay đổi tên các cạnh này.</p></div>
      </div>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">2. Cạnh kề và cạnh đối phụ thuộc vào góc đang xét</h4>
      <p>Để gọi tên cạnh kề và cạnh đối, trước tiên hãy chọn một trong hai góc nhọn của tam giác vuông. Cạnh kề là cạnh góc vuông có chung đỉnh với góc vừa chọn. Cạnh đối là cạnh góc vuông nằm đối diện góc đó.</p>
      <div className="space-y-3 rounded-xl border border-indigo-100 bg-slate-50 p-3">
        <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Chọn góc nhọn cần xét">
          {[1,2].map(value=><button key={value} type="button" aria-pressed={angle===value}
            onClick={()=>setAngle(value as 1|2)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${angle===value?'border-violet-500 bg-violet-100 text-violet-800':'border-indigo-200 bg-white text-slate-700'}`}>Xét góc {value===1?'B':'C'}</button>)}
        </div>
        <SideTriangle angle={angle} showRoles/>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-lg bg-violet-100 p-2 text-violet-800"><strong className="block">BC</strong>Cạnh huyền</div>
          <div className="rounded-lg bg-teal-100 p-2 text-teal-800"><strong className="block">{angle===1?'AB':'AC'}</strong>Cạnh kề</div>
          <div className="rounded-lg bg-orange-100 p-2 text-orange-800"><strong className="block">{angle===1?'AC':'AB'}</strong>Cạnh đối</div>
        </div>
        <p className="text-center text-sm text-slate-600">Thử đổi góc B và C, rồi quan sát màu của hai cạnh góc vuông.</p>
      </div>
      <p><strong>Ghi nhớ:</strong> Khi đổi góc nhọn đang xét, cạnh kề và cạnh đối đổi vai trò cho nhau. Cạnh huyền vẫn giữ nguyên.</p>
    </div>
    <div className="space-y-3 rounded-xl bg-violet-50 p-4">
      <h4 className="font-bold text-violet-900">Ví dụ giải từng bước</h4>
      <p>Cho tam giác DEF vuông tại E. Xác định cạnh huyền, cạnh kề và cạnh đối khi xét góc D, sau đó xét góc F.</p>
      <SideTriangle letters={['E','D','F']} rotated/>
      <ol className="list-decimal space-y-2 pl-5">
        <li><strong>Tìm góc vuông:</strong> góc DEF bằng 90°, tại E.</li>
        <li><strong>Tìm cạnh huyền:</strong> cạnh đối diện E là DF, nên DF là cạnh huyền.</li>
        <li><strong>Xét góc D:</strong> DE đi qua D và là cạnh góc vuông, nên DE là cạnh kề. EF đối diện D nên là cạnh đối.</li>
        <li><strong>Đổi sang góc F:</strong> EF đi qua F nên là cạnh kề. DE đối diện F nên là cạnh đối. DF vẫn là cạnh huyền.</li>
      </ol>
      <div className="overflow-x-auto rounded-lg border border-violet-200 bg-white">
        <table className="w-full text-left text-sm"><thead><tr className="bg-violet-100"><th className="p-2">Góc xét</th><th className="p-2">Cạnh huyền</th><th className="p-2">Cạnh kề</th><th className="p-2">Cạnh đối</th></tr></thead>
          <tbody><tr><td className="p-2">D</td><td className="p-2">DF</td><td className="p-2">DE</td><td className="p-2">EF</td></tr><tr className="border-t border-violet-100"><td className="p-2">F</td><td className="p-2">DF</td><td className="p-2">EF</td><td className="p-2">DE</td></tr></tbody></table>
      </div>
    </div>
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
      <strong>Chuẩn bị cho mục tiêu tiếp theo</strong>
      <p className="mt-1">Khi áp dụng định lí Pythagore, việc tìm đúng cạnh huyền rất quan trọng. Hãy luôn xác định góc vuông trước, rồi chọn cạnh đối diện với góc vuông để nhận biết cạnh huyền.</p>
    </div>
  </div>;
}

export function SidesExerciseFigure({index}:{index:number}) {
  if (index===0) return <SideTriangle/>;
  if (index===1) return <SideTriangle angle={2}/>;
  if (index===2) return <SideTriangle letters={['E','D','F']} angle={1} rotated/>;
  if (index===3) return <SideTriangle angle={2}/>;
  return null;
}
