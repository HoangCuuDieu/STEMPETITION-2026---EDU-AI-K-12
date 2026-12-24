import { useState } from 'react';
const colors = { a: '#0d9488', b: '#ea580c', c: '#7c3aed', triangle: '#f0f4ff' };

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


export function TriangleSideRolesWidget() {
  const [angle,setAngle] = useState<1|2>(1);
  return <div className="space-y-3 rounded-xl border border-indigo-100 bg-slate-50 p-3">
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
      </div>;
}

export function PythagoreAreaControls({a,b,setA,setB}:{a:number;b:number;setA:(value:number)=>void;setB:(value:number)=>void}) {
  const c2=a*a+b*b;
  return <div className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/60 p-4">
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
      </div>;
}

export function PythagoreAreaDissection({a,b}:{a:number;b:number}) {
  return <div className="grid gap-3 sm:grid-cols-2">
        <figure className="rounded-xl border border-indigo-100 p-3 text-center"><Dissection a={a} b={b} layout="hypotenuse"/><figcaption className="mt-2 text-sm"><strong>Cách ghép 1</strong><span className="block text-slate-600">Phần tím còn lại có diện tích c².</span></figcaption></figure>
        <figure className="rounded-xl border border-indigo-100 p-3 text-center"><Dissection a={a} b={b} layout="legs"/><figcaption className="mt-2 text-sm"><strong>Cách ghép 2</strong><span className="block text-slate-600">Hai ô còn lại có diện tích a² + b².</span></figcaption></figure>
      </div>;
}
