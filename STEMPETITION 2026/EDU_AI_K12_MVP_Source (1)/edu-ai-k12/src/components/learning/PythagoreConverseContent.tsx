import { PythagoreTriangle } from './PythagoreHypotenuseContent';

const topic = 'Toán · Định lí Pythagore đảo';

export const converseExercises = [
  {topic, question:'Tam giác ABC có AB = 13 cm, AC = 12 cm và BC = 5 cm. Tam giác vuông tại đỉnh nào?', options:['Đỉnh A','Đỉnh B','Đỉnh C','Không phải tam giác vuông'], correct:'C',
    explanation:'AB = 13 cm là cạnh dài nhất. AC² + BC² = 12² + 5² = 169 = AB². Theo định lí Pythagore đảo, tam giác ABC vuông tại C, đỉnh đối diện cạnh AB.', followUp:'Làm thế nào xác định đỉnh góc vuông sau khi kiểm tra ba độ dài?'},
  {topic, type:'true_false', question:'Tam giác có ba cạnh dài 6 cm, 8 cm và 11 cm là tam giác vuông.',
    correct:'false', explanation:'Ba độ dài tạo thành một tam giác vì 6 + 8 > 11. Tuy nhiên, 6² + 8² = 100 khác 11² = 121. Vì vậy tam giác này không vuông.', followUp:'Vì sao hai vế phải bằng nhau chính xác để kết luận tam giác vuông?'},
  {topic, type:'short_answer', question:'Tam giác PQR có PQ = 2 cm, PR = 3 cm và QR = √13 cm. Góc QPR bằng bao nhiêu độ? Chỉ nhập số.',
    correct:'90', alternatives:[], answerKind:'number', explanation:'QR là cạnh dài nhất. PQ² + PR² = 4 + 9 = 13 = QR². Theo định lí Pythagore đảo, tam giác PQR vuông tại P, nên góc QPR bằng 90°.', followUp:'Định lí Pythagore đảo có áp dụng được nếu các độ dài không phải số nguyên không?'},
  {topic, type:'matching', question:'Ghép mỗi nhóm độ dài ba cạnh với kết luận chính xác.',
    items:['6 cm, 8 cm, 10 cm','5 cm, 5 cm, 6 cm','2 cm, 3 cm, 6 cm'], targets:['Không tạo thành tam giác','Tam giác vuông','Tam giác không vuông'], correct:'2,3,1',
    explanation:'6² + 8² = 10² nên nhóm đầu tạo tam giác vuông. Nhóm thứ hai tạo tam giác nhưng 5² + 5² = 50 khác 6² = 36. Nhóm cuối không tạo tam giác vì 2 + 3 < 6.', followUp:'Vì sao phải kiểm tra bất đẳng thức tam giác trước khi áp dụng định lí đảo?'},
  {topic, type:'ordering', question:'Sắp xếp các bước kiểm tra tam giác ABC với AB = 20 cm, AC = 21 cm và BC = 29 cm có vuông hay không.',
    items:['Kết luận tam giác ABC vuông tại A theo định lí Pythagore đảo','Tính AB² + AC² = 841 và BC² = 841','Xác định BC dài nhất và kiểm tra 20 + 21 > 29','So sánh hai kết quả và nhận thấy chúng bằng nhau'],
    correct:'3,2,4,1', explanation:'Xác định cạnh dài nhất, kiểm tra điều kiện tạo thành tam giác, tính hai vế của hệ thức rồi so sánh. Vì hai vế bằng nhau nên góc đối diện BC là góc vuông tại A.', followUp:'Nếu hai vế khác nhau nhưng ba cạnh vẫn tạo thành tam giác thì kết luận thế nào?'},
];

function UnmarkedTriangle({ab,ac,bc,labels,vertices=['A','B','C']}:{
  ab:number; ac:number; bc:number; labels:[string,string,string]; vertices?:[string,string,string];
}) {
  const horizontal=(ab*ab+ac*ac-bc*bc)/(2*ab);
  const height=Math.sqrt(ac*ac-horizontal*horizontal);
  const minX=Math.min(0,horizontal), maxX=Math.max(ab,horizontal);
  const scale=Math.min(205/(maxX-minX),132/height);
  const left=(310-(maxX-minX)*scale)/2;
  const ax=left-minX*scale, bx=ax+ab*scale, cx=ax+horizontal*scale;
  const base=165, cy=base-height*scale;
  return <svg viewBox="0 0 310 210" className="mx-auto h-auto w-full max-w-[310px]" role="img"
    aria-label={`Tam giác ${vertices.join('')} có ${vertices[0]}${vertices[1]} = ${labels[0]}, ${vertices[0]}${vertices[2]} = ${labels[1]}, ${vertices[1]}${vertices[2]} = ${labels[2]}. Góc chưa được đánh dấu.`}>
    <path d={`M${ax} ${base} L${bx} ${base} L${cx} ${cy} Z`} fill="#f5f3ff" stroke="#6d28d9" strokeWidth="2.5" strokeLinejoin="round"/>
    <g fontSize="14" fontWeight="600" fill="#334155" textAnchor="middle">
      <text x={ax-9} y={base+14}>{vertices[0]}</text>
      <text x={bx+9} y={base+14}>{vertices[1]}</text>
      <text x={cx} y={cy-9}>{vertices[2]}</text>
      <text x={(ax+bx)/2} y={base+22}>{labels[0]}</text>
      <text x={(ax+cx)/2-9} y={(base+cy)/2-5} textAnchor="end">{labels[1]}</text>
      <text x={(bx+cx)/2+9} y={(base+cy)/2-5} textAnchor="start">{labels[2]}</text>
    </g>
  </svg>;
}

export function ConverseTheory() {
  return <div className="space-y-5">
    <div className="space-y-3">
      <h4 className="font-bold">1. Từ hệ thức Pythagore đến định lí đảo</h4>
      <p>Ở mục tiêu 7, bạn đã biết kiểm tra ba số có thỏa mãn hệ thức a² + b² = c² hay không. Bây giờ, giả sử chỉ biết độ dài ba cạnh của một tam giác mà chưa biết góc nào vuông. Liệu hệ thức này có giúp xác định tam giác vuông?</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-indigo-100 p-3">
          <h5 className="font-bold text-violet-800">Định lí Pythagore</h5>
          <p className="mt-1 text-sm">Nếu tam giác ABC vuông tại A thì AB² + AC² = BC².</p>
          <PythagoreTriangle a={3} b={4} verticalLabel="3" horizontalLabel="4" hypotenuseLabel="5"/>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
          <h5 className="font-bold text-teal-800">Định lí Pythagore đảo</h5>
          <p className="mt-1 text-sm">Nếu tam giác ABC có AB² + AC² = BC² thì tam giác ABC vuông tại A.</p>
          <UnmarkedTriangle ab={3} ac={4} bc={5} labels={['3','4','5']}/>
        </div>
      </div>
      <p>Trong định lí đảo, hệ thức về độ dài là giả thiết. Từ giả thiết đó, ta xác định góc vuông ở đỉnh đối diện cạnh có bình phương bằng tổng bình phương hai cạnh còn lại.</p>
    </div>
    <div className="space-y-3">
      <h4 className="font-bold">2. Vì sao định lí đảo đúng?</h4>
      <p>Giả sử tam giác ABC có AB² + AC² = BC². Dựng tam giác DEF vuông tại D sao cho DE = AB và DF = AC.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <figure className="rounded-xl border border-indigo-100 p-3 text-center">
          <UnmarkedTriangle ab={6} ac={8} bc={10} labels={['6 cm','8 cm','10 cm']}/>
          <figcaption className="text-sm">Tam giác ABC cần xác định góc A</figcaption>
        </figure>
        <figure className="rounded-xl border border-indigo-100 p-3 text-center">
          <PythagoreTriangle a={6} b={8} verticalLabel="6 cm" horizontalLabel="8 cm" hypotenuseLabel="EF" vertices={['D','E','F']}/>
          <figcaption className="text-sm">Tam giác DEF được dựng vuông tại D</figcaption>
        </figure>
      </div>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Theo định lí Pythagore trong tam giác DEF, EF² = DE² + DF² = AB² + AC².</li>
        <li>Từ giả thiết AB² + AC² = BC², suy ra EF² = BC². Vì các độ dài đều dương, EF = BC.</li>
        <li>Hai tam giác ABC và DEF có ba cặp cạnh bằng nhau (AB = DE, AC = DF, BC = EF), nên bằng nhau theo trường hợp cạnh – cạnh – cạnh.</li>
        <li>Góc BAC bằng góc EDF = 90°. Vậy tam giác ABC vuông tại A.</li>
      </ol>
    </div>
    <div className="space-y-3 rounded-xl border border-indigo-100 p-4">
      <h4 className="font-bold">3. Áp dụng để xác định đỉnh góc vuông</h4>
      <p>Cho tam giác ABC có AB = 5 cm, AC = 13 cm và BC = 12 cm. Tam giác có vuông không và nếu có thì vuông tại đâu?</p>
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <UnmarkedTriangle ab={5} ac={13} bc={12} labels={['5 cm','13 cm','12 cm']}/>
        <ol className="list-decimal space-y-2 pl-5">
          <li>AC = 13 cm là cạnh dài nhất.</li>
          <li>AB² + BC² = 5² + 12² = 169 cm² và AC² = 13² = 169 cm².</li>
          <li>Vì AB² + BC² = AC², theo định lí Pythagore đảo, tam giác ABC vuông tại B.</li>
        </ol>
      </div>
      <p className="text-sm text-slate-600">Định lí đảo cũng áp dụng cho độ dài không nguyên. Chẳng hạn 1,5 cm, 2 cm và 2,5 cm thỏa mãn hệ thức vì 2,25 + 4 = 6,25.</p>
    </div>
    <div className="space-y-2">
      <h4 className="font-bold">4. Khi chỉ biết ba độ dài</h4>
      <p>Xếp ba độ dài dương theo thứ tự a ≤ b ≤ c. Ba độ dài tạo thành một tam giác khi tổng hai cạnh nhỏ lớn hơn cạnh dài nhất, tức a + b &gt; c.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-indigo-100 p-3">
          <h5 className="font-bold">4 cm, 5 cm, 6 cm</h5>
          <UnmarkedTriangle ab={4} ac={5} bc={6} labels={['4 cm','5 cm','6 cm']}/>
          <p className="text-sm">4 + 5 &gt; 6 nên tạo thành tam giác. 4² + 5² = 41 khác 6² = 36, nên tam giác không vuông.</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
          <h5 className="font-bold">2 cm, 3 cm, 5 cm</h5>
          <svg viewBox="0 0 310 210" className="mx-auto h-auto w-full max-w-[310px]" role="img" aria-label="Hai đoạn 2 cm và 3 cm ghép thẳng thành đoạn 5 cm">
            <path d="M45 111 H125" stroke="#0d9488" strokeWidth="4" strokeLinecap="round"/>
            <path d="M125 111 H245" stroke="#ea580c" strokeWidth="4" strokeLinecap="round"/>
            <path d="M45 125 V135 H245 V125" fill="none" stroke="#64748b" strokeWidth="1.5"/>
            <g fill="#334155" fontSize="14" textAnchor="middle" fontWeight="600"><text x="85" y="99">2 cm</text><text x="185" y="99">3 cm</text><text x="145" y="154">5 cm</text></g>
            {[45,125,245].map(x=><circle key={x} cx={x} cy="111" r="3" fill="#334155"/>)}
          </svg>
          <p className="text-sm">2 + 3 = 5 nên ba đoạn chỉ có thể nằm thẳng hàng khi ghép kín. Chúng không tạo thành tam giác.</p>
        </div>
      </div>
    </div>
    <div className="space-y-2 rounded-xl bg-violet-50 p-4">
      <h4 className="font-bold text-violet-900">Quy trình kiểm tra</h4>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Thống nhất đơn vị, xác định cạnh dài nhất và kiểm tra điều kiện tạo thành tam giác nếu chỉ biết ba độ dài.</li>
        <li>Tính tổng bình phương hai cạnh nhỏ và bình phương cạnh dài nhất.</li>
        <li>Nếu bằng nhau, áp dụng định lí Pythagore đảo và xác định góc vuông đối diện cạnh dài nhất. Nếu khác nhau, tam giác tồn tại nhưng không vuông.</li>
      </ol>
      <p className="text-sm text-slate-700">Hãy so sánh các giá trị chính xác trước khi làm tròn. Ở mục tiêu 9, bạn sẽ kết hợp các kiến thức này để giải bài toán hình học.</p>
    </div>
  </div>;
}

export function ConverseExerciseFigure({index}:{index:number}) {
  if (index===0) return <UnmarkedTriangle ab={13} ac={12} bc={5} labels={['13 cm','12 cm','5 cm']}/>;
  if (index===2) return <UnmarkedTriangle ab={2} ac={3} bc={Math.sqrt(13)} vertices={['P','Q','R']} labels={['2 cm','3 cm','√13 cm']}/>;
  return null;
}
