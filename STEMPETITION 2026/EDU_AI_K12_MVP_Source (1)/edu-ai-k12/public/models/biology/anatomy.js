// Original, stylised educational 3D cutaway meshes, not patient scans.
// Coordinate convention: +Y superior, +Z anterior (toward the viewer).
const PI=Math.PI, TAU=PI*2;
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const C={red:'#b94f51',deep:'#8b3848',pink:'#e5a29d',rose:'#d37f84',rim:'#f5c6ae',cream:'#f2d8bd',blue:'#4889b6',artery:'#d95e57',green:'#74aa81',bile:'#a3bd56',yellow:'#e4b65b',violet:'#9d7bb4',cyan:'#8cc5de'};
function grid(fn,nu=30,nv=24,reverse=false){
 const p=[],n=[],idx=[];
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const u=i/nu,v=j/nv,x=fn(u,v),du=sub(fn(clamp(u+.001,0,1),v),fn(clamp(u-.001,0,1),v)),dv=sub(fn(u,clamp(v+.001,0,1)),fn(u,clamp(v-.001,0,1)));
  const normal=unit(cross(du,dv));p.push(...x);n.push(...mul(normal,reverse?-1:1));
 }
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
 return{p:new Float32Array(p),n:new Float32Array(n),idx:new Uint16Array(idx)};
}
function maker(id){
 const meshes=[],pins=[],flows=[],motionGroups={};
 function mesh(geo,color,group='base'){meshes.push({geo,color,group});}
 function pin(name,xyz,description){pins.push({name,xyz,description});}
 function flow(points,color,count=5,r=.055,group='base',speed=1){flows.push({points,color,count,r,group,speed});}
 function ell(c,s,color,group='base',shape=null,cut=0,inner=.8,innerColor=C.deep,rim=C.rim){
  const start=cut?PI*(.5+cut/2):0,end=cut?PI*(2.5-cut/2):TAU;
  const pos=(u,v,k=1)=>{const th=PI*(u-.5)*.9999,ph=start+(end-start)*v,local=[s[0]*Math.cos(th)*Math.cos(ph),s[1]*Math.sin(th),s[2]*Math.cos(th)*Math.sin(ph)];const q=shape?shape(local,th,ph):local;return add(c,mul(q,k));};
  mesh(grid((u,v)=>pos(u,v),32,36),color,group);
  if(cut){
   if(inner>.02)mesh(grid((u,v)=>pos(u,v,inner),32,36,true),innerColor,group);
   for(const edge of [0,1])mesh(grid((u,v)=>lerp(pos(u,edge),pos(u,edge,inner),v),32,2,edge===1),rim,group);
  }
  return pos;
 }
 function pathAt(points,t){
  t=clamp(t,0,1);const l=(points.length-1)*t,i=Math.min(points.length-2,Math.floor(l)),f=l-i,a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  return b.map((v,j)=>.5*((2*v)+(-a[j]+c[j])*f+(2*a[j]-5*v+4*c[j]-d[j])*f*f+(-a[j]+3*v-3*c[j]+d[j])*f*f*f));
 }
 function sweep(points,r,color,group='base',cut=0,thick=.25,innerColor=C.deep,rim=C.rim){
  const radius=t=>typeof r==='function'?r(t):r;
  const a=cut?PI*cut:0,b=cut?TAU-PI*cut:TAU;
  const pos=(u,v,k=1)=>{const c=pathAt(points,u),t=unit(sub(pathAt(points,Math.min(1,u+.001)),pathAt(points,Math.max(0,u-.001)))),ref=Math.abs(t[2])>.96?[0,1,0]:[0,0,1],front=unit(sub(ref,mul(t,dot(ref,t)))),right=unit(cross(t,front)),angle=a+(b-a)*v;return add(c,mul(add(mul(front,Math.cos(angle)),mul(right,Math.sin(angle))),radius(u)*k));};
  const steps=Math.min(160,Math.max(30,points.length*14)),res=24;
  mesh(grid((u,v)=>pos(u,v),steps,res,true),color,group);
  if(cut){
   mesh(grid((u,v)=>pos(u,v,1-thick),steps,res),innerColor,group);
   for(const e of [0,1])mesh(grid((u,v)=>lerp(pos(u,e),pos(u,e,1-thick),v),steps,2,e===1),rim,group);
  }
  for(const edge of [0,1])mesh(grid((u,v)=>lerp(pos(edge,u),cut?pos(edge,u,1-thick):pathAt(points,edge),v),res,2,edge===0),cut?rim:color,group);
  return pos;
 }
 function line(points,r,color,group='base'){return sweep(points,r,color,group);}
 function nodules(points,r,color,group='base'){for(let i=0;i<points.length;i++)ell(points[i],[r,r*.88,r*.95],color,group);}
 function motion(group,type,amount=.06,center=[0,0,0]){motionGroups[group]={type,amount,center};}
 return{model:{id,meshes,pins,flows,motionGroups},ell,sweep,line,nodules,pin,flow,motion,pathAt};
}
const taper=(v,th)=>[v[0]*(.73+.27*Math.sin(th)),v[1],v[2]*(.87+.13*Math.sin(th))];
const lobed=(freq,amp=.045)=>(v,th,ph)=>mul(v,1+amp*Math.sin(th*freq+Math.sin(ph*4)*1.8)*Math.cos(ph*freq*.61));
function heart(m){
 const {ell,line,sweep,pin,flow,motion}=m,g='beat';
 // Four openings: patient right is viewer left; LV wall is thicker.
 ell([-.64,.47,0],[.59,.57,.58],C.rose,g,null,.73,.82,'#844858');
 ell([.62,.55,-.06],[.58,.52,.55],C.rose,g,null,.73,.80,'#913d4c');
 ell([-.49,-.43,-.04],[.70,.93,.69],C.red,g,taper,.76,.79,'#773c4a');
 ell([.42,-.54,-.02],[.80,1.18,.74],C.red,g,taper,.76,.62,'#853a49');
 ell([-.03,-.24,-.58],[.99,1.12,.31],'#b75b59',g,taper);
 // Septal wall, valve cusps and papillary cords.
 ell([.02,-.54,-.16],[.14,1.0,.52],'#ca7672',g);
 for(const [x,y] of [[-.60,-.01],[.58,.02]]){
  for(let k=0;k<3;k++){ell([x+(k-1)*.17,y, .18+Math.abs(k-1)*.07],[.17,.055,.25],C.cream,g);}
  for(const dx of [-.17,.18])line([[x+dx,y-.03,.24],[x+dx*.55,y-.38,.09],[x,y-.71,.05]],.024,C.cream,g);
 }
 const cava=[[-.97,1.63,-.12],[-.95,1.2,-.12],[-.75,.66,-.13]],ivc=[[-.95,-.76,-.36],[-.96,-.18,-.35],[-.81,.38,-.26]],ao=[[.64,-.19,-.24],[.55,.67,-.18],[.44,1.43,-.15],[.02,1.75,-.18],[-.44,1.45,-.38],[-.48,.98,-.55]],pa=[[-.48,-.26,.02],[-.33,.57,.12],[-.03,1.04,.22],[.63,1.10,.15],[1.23,1.05,-.03]];
 line(cava,.21,C.blue,g);line(ivc,.19,C.blue,g);line(ao,.25,C.artery,g);line(pa,.21,C.blue,g);
 for(const x of [-.18,.10,.37])line([[x,1.55,-.18],[x-.06,1.93,-.2]],.105,C.artery,g);
 for(const y of [.51,.85])line([[1.35,y,-.25],[.92,y,-.21],[.62,.58,-.16]],.13,C.artery,g);
 // Coronary vessel follows posterior/outer surface rather than obstructing cavities.
 line([[-1.02,.11,-.03],[-1.14,-.32,.02],[-.92,-.77,.02],[-.55,-1.22,-.1]],.047,'#b54d48',g);
 pin('Tâm nhĩ phải',[-.72,.49,.63],'Nhận máu ít oxy từ tĩnh mạch chủ.');
 pin('Tâm thất phải',[-.61,-.63,.69],'Bơm máu ít oxy qua van động mạch phổi đến phổi.');
 pin('Tâm nhĩ trái',[.64,.6,.60],'Nhận máu giàu oxy từ tĩnh mạch phổi.');
 pin('Tâm thất trái',[.64,-.65,.73],'Thành cơ dày, bơm máu vào tuần hoàn cơ thể.');
 pin('Động mạch chủ',[.12,1.66,.15],'Đưa máu giàu oxy từ thất trái đi nuôi cơ thể.');
 pin('Động mạch phổi',[.86,1.1,.45],'Dẫn máu ít oxy từ thất phải đến phổi.');
 pin('Van nhĩ–thất',[.05,-.02,.52],'Van ba lá bên phải, van hai lá bên trái; ngăn dòng máu chảy ngược.');
 pin('Vách liên thất',[.01,-.92,.37],'Ngăn hai tâm thất; hạn chế trộn máu hai bên.');
 flow([cava[0],cava[1],[-.64,.44,.15],[-.57,-.62,.14],...pa.slice(1)],'#77b9e8',5,.064,g,1);
 flow([[1.35,.85,-.12],[.64,.55,.17],[.55,-.7,.12],...ao.slice(1)],'#ffb2a0',5,.064,g,1);
 motion(g,'beat',.075);
}
function brain(m){
 const {ell,line,pin,flow}=m;
 ell([-.73,.35,-.14],[.91,1.13,.84],'#d7a79a','base',lobed(13,.068));
 ell([.72,.35,-.14],[.91,1.13,.84],'#d7a79a','base',lobed(13,.07),.79,.65,'#c2a2bf','#f2daca');
 // Sectioned cerebral white matter & deep structures (schematic).
 ell([.72,.34,-.22],[.58,.78,.30],'#eed6c6','base',lobed(8,.05),.79,.50,'#d7acc0');
 line([[.39,.35,.09],[.39,.65,.16],[.72,.79,.18],[1.03,.61,.16],[1.09,.27,.10]],.10,'#f2e0cc');
 ell([.71,.23,.11],[.27,.25,.18],'#b785a9');ell([.67,-.08,.14],[.15,.15,.12],'#a87d9a');
 ell([.55,-.78,-.27],[.7,.47,.61],'#c69a90','base',lobed(19,.055));ell([-.62,-.78,-.23],[.55,.39,.49],'#c69a90','base',lobed(19,.055));
 line([[.30,-.25,-.16],[.21,-.67,-.08],[.18,-1.2,-.04],[.17,-1.62,-.04]],t=>.22-.11*t,'#e0b6a0');
 for(let i=0;i<5;i++){const y=.14+i*.16;line([[.06,y,-.04],[.25,y+.11,-.04],[.42,y+.10,.02]],.022,'#e1c4ac');}
 pin('Đại não',[-.84,.79,.65],'Hai bán cầu xử lý cảm giác, suy nghĩ và vận động có chủ ý.');
 pin('Vỏ đại não',[1.27,.75,.33],'Lớp chất xám ở bề mặt có các nếp cuộn.');
 pin('Thể chai',[.76,.76,.37],'Bó sợi thần kinh nối hai bán cầu đại não.');
 pin('Đồi thị',[.75,.24,.38],'Tham gia chuyển tiếp thông tin cảm giác đến vỏ đại não.');
 pin('Tiểu não',[.89,-.84,.30],'Phối hợp động tác và giữ thăng bằng.');
 pin('Thân não',[.26,-1.25,.20],'Liên hệ tủy sống, tham gia điều hòa thở và nhiều phản xạ.');
 flow([[.2,-1.5,.03],[.23,-.7,.10],[.67,.19,.19],[.71,.77,.4],[1.25,1.0,.35]],'#f5cf6d',7,.045);
}
function lungs(m){
 const {ell,line,nodules,pin,flow,motion}=m;
 const shape=(v,th)=>[v[0]*(.88-.23*Math.sin(th))+.075*Math.sin(th),v[1],v[2]*(.94-.09*Math.sin(th))];
 for(const [side,count] of [[-1,3],[1,2]]){
  const g=side===-1?'right-lung':'left-lung',x=side*.87;
  ell([x,.0,-.12],[.76,1.45,.77],'#d99b9f',g,shape,.76,.74,'#e6b2a6','#f4ccc1');
  // Lobar fissures as recessed-colour arcs on side/back tissue.
  for(let j=1;j<count;j++){const y=.95-j*2.05/count;line([[x-.63,y+.12,-.22],[x,y-.14,-.8],[x+.58,y-.23,-.22]],.036,'#ad777f',g);}
  const main=[[0,.8,.02],[x*.53,.48,.02],[x,.18,.03],[x,-.22,.10]];
  line(main,.115,'#efcead',g);
  for(const [dy,dx] of [[.65,.28],[.25,-.28],[-.28,.3],[-.72,.1],[-.96,-.22]]){
   const end=[x+dx,dy,.3],br=[[x,dy*.35,.07],[x+dx*.55,dy*.75,.16],end];
   line(br,.063,'#f1d6ba',g);
   for(let k=0;k<5;k++){const a=k*TAU/5;ell([end[0]+.085*Math.cos(a),end[1]+.095*Math.sin(a),end[2]+.025],[.075,.074,.07],'#efb6b0',g);}
   flow([...main.slice(0,3),...br.slice(1)],'#a9e1dc',3,.032,g,.8);
  }
  motion(g,'breath',.08,[x,-.6,0]);
 }
 line([[0,1.74,-.05],[0,1.12,-.02],[0,.76,0]],.157,'#d2bca7');
 for(let j=0;j<9;j++){const y=.86+j*.097;ell([0,y,-.05],[.185,.028,.177],'#ebd9bb');}
 pin('Khí quản',[0,1.43,.19],'Ống dẫn khí xuống hai phế quản chính.');
 pin('Phổi phải',[-1.15,.94,.54],'Ba thùy; trao đổi khí với máu.');
 pin('Phổi trái',[1.14,.96,.54],'Hai thùy, có chỗ dành cho tim.');
 pin('Phế quản',[-.46,.45,.27],'Phân nhánh dẫn khí tới tiểu phế quản.');
 pin('Phế nang',[1.19,-.72,.5],'Túi khí nhỏ nơi O₂ và CO₂ khuếch tán qua thành phế nang–mao mạch.');
 pin('Màng phổi',[-1.53,-.48,.13],'Hai lá màng giảm ma sát khi phổi di chuyển.');
}
function smallIntestine(m){
 const {sweep,line,ell,pin,flow,motion}=m;
 const points=[[-.78,1.30,0],[-.15,1.32,-.05],[.75,1.18,0],[1.07,.89,.02],[.77,.57,0],[-.72,.57,0],[-1.12,.25,.0],[-.77,-.06,.02],[.75,-.06,0],[1.12,-.36,0],[.75,-.67,0],[-.76,-.67,0],[-1.12,-.96,0],[-.73,-1.23,.0],[.24,-1.28,.0],[.75,-1.43,.0]];
 sweep(points,t=>.207+.024*Math.sin(t*PI),'#d99183','gut',.73,.29,'#bd7775','#f4c5ad');
 // Villi: enlarged representative mucosa on several stretches, not life-size.
 for(let k=0;k<24;k++){const t=.19+k*.025,p=m.pathAt(points,t);ell([p[0],p[1],p[2]-.095],[.038,.055,.072],'#f1c4a6','gut');}
 pin('Tá tràng',[-.65,1.32,.29],'Nhận dịch mật và dịch tụy để hỗ trợ tiêu hóa.');
 pin('Hỗng tràng',[-.19,.57,.26],'Hấp thu phần lớn dưỡng chất đã phân giải.');
 pin('Hồi tràng',[.15,-1.30,.28],'Hấp thu vitamin B12 cùng yếu tố nội tại và tái hấp thu muối mật.');
 pin('Nhung mao',[.18,-.06,.15],'Tăng diện tích hấp thu; được thể hiện phóng đại.');
 pin('Thành cơ trơn',[1.1,-.4,.19],'Co bóp phối hợp giúp trộn và vận chuyển dịch tiêu hóa.');
 flow(points,'#e9bf72',9,.073,'gut',.64);motion('gut','peristalsis',.018);
}
function largeIntestine(m){
 const {sweep,line,pin,flow}=m;
 const p=[[-.96,-1.13,0],[-1.13,-.57,0],[-1.13,.81,0],[-.9,1.22,0],[0,1.29,0],[.98,1.17,0],[1.15,.77,0],[1.12,-.62,0],[.86,-1.05,0],[.28,-.9,0],[-.14,-1.15,0],[.0,-1.66,0]];
 sweep(p,t=>.25+.045*Math.cos(t*TAU*24),'#c88d82','colon',.65,.27,'#ad716b','#f1c8b1');
 line([[-.97,-1.18,-.05],[-.95,-1.43,-.04],[-.72,-1.57,0]],.09,'#c78c80','colon');
 pin('Manh tràng',[-1.02,-1.1,.33],'Đoạn đầu ruột già, nhận dịch từ hồi tràng.');
 pin('Đại tràng lên',[-1.12,.13,.3],'Hấp thu nước và điện giải.');
 pin('Đại tràng ngang',[.0,1.29,.33],'Vận chuyển và tiếp tục cô đặc chất bã.');
 pin('Đại tràng xuống',[1.1,.2,.33],'Đưa chất bã đến đại tràng sigma.');
 pin('Đại tràng sigma',[.6,-1.0,.32],'Nối đại tràng xuống với trực tràng.');
 pin('Trực tràng',[0,-1.48,.31],'Lưu trữ phân trước khi đại tiện.');
 flow(p,'#d9b26f',7,.082,'colon',.36);m.motion('colon','peristalsis',.021);
}
function liver(m){
 const {ell,line,pin,flow}=m;
 const shape=(v,th,ph)=>[v[0],v[1]*(.85+.14*Math.cos(ph)),v[2]*(.91+.09*Math.sin(th))];
 ell([-.57,.27,-.05],[1.09,1.03,.83],'#a96054','base',shape,.74,.54,'#b97563','#dcad8d');
 ell([.75,.43,-.08],[.81,.66,.60],'#bf7b65','base',shape,.77,.55,'#bb7966','#e0ba9d');
 ell([-.57,.27,-.19],[.85,.77,.30],'#bc7c6b');ell([.75,.43,-.18],[.66,.52,.26],'#c58a73');
 for(let i=0;i<17;i++){const t=i*2.399,y=.23+.53*Math.sin(t),x=-.56+.62*Math.cos(t);ell([x,y,.05],[.036,.035,.025],'#cd9a80');}
 const portal=[[.1,-1.35,.0],[.08,-.58,.0],[-.10,-.02,.05],[-.75,.3,.11],[-1.19,.65,.17]];
 line(portal,.108,C.blue);line([[.08,-.58,0],[.35,-.04,.06],[.92,.5,.12]],.09,C.blue);
 line([[.28,-1.36,.1],[.25,-.52,.13],[-.12,.05,.18],[-.89,.48,.2]],.052,C.artery);
 line([[.42,-1.37,.16],[.35,-.48,.22],[.1,-.06,.25],[-.83,.39,.25]],.060,C.bile);
 line([[.35,-.48,.22],[.73,.12,.25],[1.11,.45,.25]],.042,C.bile);
 ell([-.34,-.68,.17],[.22,.43,.23],'#8fb47c','base',taper);
 pin('Thùy phải',[-1.13,.63,.58],'Thùy lớn hơn, gồm nhiều tiểu thùy gan.');
 pin('Thùy trái',[1.12,.67,.43],'Thùy nhỏ hơn, tham gia các chức năng chuyển hóa chung.');
 pin('Tĩnh mạch cửa',[.02,-.82,.24],'Mang máu giàu dưỡng chất từ đường tiêu hóa đến gan.');
 pin('Động mạch gan',[.27,-.69,.30],'Cấp máu giàu oxy cho gan.');
 pin('Đường mật',[.65,.13,.35],'Dẫn mật được tạo bởi tế bào gan.');
 pin('Túi mật',[-.34,-.8,.43],'Lưu trữ và cô đặc mật do gan tạo ra.');
 flow(portal,'#87b5e0',5,.054);flow([[-.83,.39,.25],[.1,-.06,.25],[.35,-.48,.22],[.42,-1.37,.16]],'#c7d87a',4,.045);
}
function kidneys(m){
 const {ell,line,pin,flow}=m;
 for(const side of [-1,1]){
  const x=side*.96,shape=v=>[v[0]+side*.24*(1-(v[1]/1.16)**2),v[1],v[2]];
  ell([x,.23,-.1],[.69,1.13,.60],'#aa655b','base',shape,side===1?.79:0,.77,'#c78b73','#ecc1a2');
  if(side===1){
   for(let j=0;j<6;j++){const a=-1.12+j*.45,y=.23+.79*Math.sin(a),xx=x+.47*Math.cos(a);line([[xx,y,.12],[x+.1,y*.55,.16],[x-.16,.12,.19]],t=>.16*(1-t)+.032,'#c07f6f');}
   line([[x-.02,.69,.19],[x-.24,.29,.22],[x-.18,-.22,.24],[x-.34,-.43,.19]],.11,'#eed3a3');
  }
  line([[x-side*.36,.23,.0],[side*.52,.33,.05],[side*.18,.45,.03]],.082,C.artery);
  line([[x-side*.34,.13,-.02],[side*.52,.11,.01],[side*.15,.2,0]],.092,C.blue);
  const ureter=[[x-side*.29,.0,.04],[x-side*.33,-.65,.03],[x-side*.47,-1.58,.03]];
  line(ureter,.065,'#e4c88e');flow(ureter,'#f6d979',4,.039);
 }
 pin('Thận nguyên vẹn',[-1.20,.42,.52],'Một trong hai thận, nằm sau ổ bụng.');
 pin('Vỏ thận',[1.58,.53,.37],'Chứa cầu thận và phần lớn các ống lượn.');
 pin('Tủy thận',[1.34,-.11,.32],'Các tháp thận chứa ống góp và quai nephron.');
 pin('Bể thận',[.79,.15,.39],'Tập trung nước tiểu từ các đài rồi dẫn vào niệu quản.');
 pin('Mạch thận',[.37,.39,.16],'Động mạch mang máu vào; tĩnh mạch đưa máu ra.');
 pin('Niệu quản',[.63,-1.23,.21],'Co bóp để đưa nước tiểu đến bàng quang.');
 flow([[.18,.45,.03],[.52,.33,.05],[.6,.23,.05],[1.2,.5,.15]],'#f4aaa0',4,.043);
}
function stomach(m){
 const {ell,line,sweep,pin,flow,motion}=m;
 const shape=(v,th)=>[v[0]-.36*Math.sin(th),v[1],v[2]];
 ell([-.14,.06,-.02],[1.09,1.15,.86],'#d69887','stomach',shape,.83,.79,'#ba786f','#f2c4ad');
 line([[-.45,1.75,-.08],[-.46,1.19,-.07],[-.42,.88,-.04]],.23,'#c98b7c','stomach');
 sweep([[.36,-.84,-.05],[.88,-.88,-.03],[1.22,-.57,-.03],[1.48,-.39,0]],t=>.29-.14*t,'#ce9384','stomach',.64,.32);
 for(let i=0;i<7;i++){let y=.71-i*.23;let dx=.55*Math.sqrt(Math.max(.1,1-y*y));line([[-.72+dx*.09,y,-.40],[-.37,y+.08,-.58],[.1,y-.05,-.52],[.36,y+.03,-.31]],.045,'#e8ae98','stomach');}
 pin('Thực quản nối tâm vị',[-.47,1.24,.25],'Dẫn thức ăn vào dạ dày.');
 pin('Đáy vị',[-.81,.85,.52],'Phần trên của dạ dày, có thể giãn để chứa thức ăn.');
 pin('Thân vị',[-.42,.05,.54],'Trộn thức ăn với dịch chứa acid và enzyme.');
 pin('Nếp niêm mạc',[-.05,-.3,.08],'Các nếp gấp giúp niêm mạc giãn khi có thức ăn.');
 pin('Môn vị',[1.18,-.62,.25],'Cơ thắt điều tiết dịch thức ăn sang tá tràng.');
 flow([[-.45,1.6,0],[-.45,.85,0],[-.65,.25,.16],[-.45,-.50,.14],[.4,-.67,.1],[1.48,-.39,0]],'#e8c17a',6,.08,'stomach',.46);motion('stomach','churn',.043);
}
function bladder(m){
 const {ell,line,pin,flow,motion}=m;
 ell([0,-.13,-.05],[1.01,1.17,.91],'#daa398','bladder',taper,.81,.78,'#bc8c7b','#f3cdb3');
 for(const side of [-1,1]){const p=[[side*1.10,1.67,-.1],[side*.88,.98,-.11],[side*.67,.33,-.02],[side*.51,-.32,.02]];line(p,.11,'#e0c390');flow(p,'#f5d97a',5,.048);}
 // Trigone etched in the inner posterior wall.
 line([[-.48,-.28,-.51],[0,-.89,-.51],[.48,-.28,-.51]],.037,'#e7baa3','bladder');
 ell([0,-.62,-.12],[.58,.36,.32],'#e9c878','bladder');
 line([[0,-1.15,-.06],[0,-1.6,-.04]],.135,'#ca9f83');
 pin('Niệu quản trái / phải',[-.91,1.09,.15],'Dẫn nước tiểu từ thận xuống bàng quang.');
 pin('Cơ bàng quang',[-.87,.3,.44],'Lớp cơ detrusor giãn khi chứa và co khi bài xuất.');
 pin('Lòng bàng quang',[0,-.41,.32],'Chứa nước tiểu; màu vàng mô phỏng dịch.');
 pin('Tam giác bàng quang',[.22,-.68,-.29],'Vùng giữa hai lỗ niệu quản và lỗ niệu đạo trong.');
 pin('Niệu đạo',[.03,-1.42,.13],'Đường bài xuất nước tiểu ra ngoài.');
 motion('bladder','churn',.045,[0,-.75,0]);
}
function pancreas(m){
 const {ell,line,pin,flow}=m;
 const p=[[-1.33,.04,0],[-.93,.17,0],[-.45,.13,0],[.02,.22,0],[.58,.36,0],[1.16,.57,0]];
 m.sweep(p,t=>.41-.22*t,'#deb57a','base',.75,.74,'#dca96a','#f4d3a4');
 // Lobules on visible outer margin, not uniform beads.
 for(let j=0;j<16;j++){const t=j/16,q=m.pathAt(p,t),r=.41-.22*t;for(const sign of [-1,1])ell([q[0],q[1]+sign*r*.78,q[2]-.12],[.13,r*.40,.16],'#e8bd84');}
 line(p,.065,'#f7e4bc');for(let j=1;j<6;j++){const q=m.pathAt(p,j/7);line([[q[0]-.02,q[1]+.19,.09],q,[q[0]+.04,q[1]-.17,.08]],.036,'#f9e5ba');}
 for(let i=0;i<6;i++){const q=m.pathAt(p,(i+.5)/7);ell([q[0],q[1]-.09,.12],[.09,.075,.074],'#9c85bb');}
 const duod=[[-.9,.55,-.13],[-1.55,.5,-.13],[-1.77,-.02,-.13],[-1.5,-.62,-.1],[-.78,-.61,-.08]];
 m.sweep(duod,.2,'#d29b83','base',.64,.3);
 pin('Đầu tụy',[-1.29,.06,.41],'Nằm trong khung tá tràng.');
 pin('Thân tụy',[-.15,.23,.31],'Mô ngoại tiết sản xuất dịch tụy.');
 pin('Đuôi tụy',[1.10,.56,.23],'Đầu thuôn nhỏ hướng về phía lách.');
 pin('Ống tụy',[-.62,.15,.13],'Dẫn dịch giàu enzyme và bicarbonate về tá tràng.');
 pin('Đảo tụy',[.47,.27,.26],'Các cụm tế bào nội tiết tiết hormone như insulin và glucagon; phóng đại.');
 pin('Tá tràng',[-1.62,-.47,.13],'Nhận dịch tụy qua đường dẫn dịch.');
 flow([...p].reverse().concat([[-1.50,-.02,-.08]]),'#f9ecb4',6,.046);flow([[.55,.25,.15],[.55,.25,.5],[.7,.55,.7]],'#a78dd2',3,.035);
}
function gallbladder(m){
 const {ell,line,pin,flow,motion}=m;
 const shape=(v,th)=>[v[0]*(1-.38*Math.sin(th)),v[1],v[2]*(1-.33*Math.sin(th))];
 ell([-.43,-.36,0],[.64,1.06,.64],'#86ad76','gall',shape,.82,.78,'#c0c886','#e3e0b1');
 ell([-.43,-.76,-.10],[.39,.39,.35],'#a1b65d','gall');
 const p=[[-.43,.6,0],[-.36,.92,0],[.02,1.01,0],[.30,.74,0],[.50,.38,0],[.51,-1.38,0]];
 line(p,.12,'#9ab87b');line([[.51,.38,0],[.50,1.17,0],[.09,1.54,0]],.12,'#86aa78');line([[.50,1.17,0],[.96,1.56,0]],.12,'#86aa78');
 pin('Đáy túi mật',[-.46,-1.17,.31],'Phần tròn dưới của túi mật.');
 pin('Thân túi mật',[-.78,-.31,.39],'Chứa và cô đặc mật bằng cách hấp thu nước.');
 pin('Cổ túi mật',[-.43,.54,.27],'Nối túi mật với ống túi mật.');
 pin('Ống túi mật',[.02,.97,.18],'Dẫn mật vào hoặc ra khỏi túi mật.');
 pin('Ống mật chủ',[.51,-.45,.17],'Đưa mật xuống tá tràng.');
 flow(p,'#d4db7a',7,.05,'base',.7);motion('gall','churn',.055,[-.43,.55,0]);
}
function spleen(m){
 const {ell,line,pin,flow}=m;
 const shape=(v,th)=>[v[0]+.22*Math.sin(th),v[1],v[2]*(.86+.11*Math.cos(th))];
 ell([0,0,-.10],[.91,1.43,.75],'#a37a96','base',shape,.82,.51,'#b7838d','#dec4b5');
 ell([.03,.0,-.18],[.67,1.12,.29],'#b57b8d');
 for(let i=0;i<14;i++){const a=i*2.4,rr=.21+.3*((i%5)/5);ell([Math.cos(a)*rr,Math.sin(a)*rr*2.0,.05+.05*(i%3)],[.12,.105,.105],'#e5d4df');}
 const p=[[1.44,.27,-.05],[.77,.28,.12],[.35,.08,.13],[.14,-.54,.17]];
 line(p,.095,C.artery);line([[.14,-.54,.17],[.43,-.09,.16],[.80,.09,.16],[1.44,.01,-.05]],.1,C.blue);
 pin('Vỏ lách',[-.84,.40,.38],'Bao mô liên kết bảo vệ và nâng đỡ lách.');
 pin('Tủy đỏ',[-.35,-.56,.17],'Lọc máu, xử lý hồng cầu già và tái chế thành phần của chúng.');
 pin('Tủy trắng',[.18,.44,.22],'Mô lympho tham gia đáp ứng miễn dịch; thể hiện phóng đại.');
 pin('Rốn lách',[.77,.12,.25],'Nơi mạch lách và các cấu trúc liên quan đi qua.');
 pin('Động mạch lách',[1.22,.28,.14],'Cấp máu vào lách.');
 flow(p,'#f4b0a2',5,.06);flow([[.15,-.5,.17],[.43,-.09,.16],[.8,.09,.16],[1.44,.01,-.05]],'#8ac0e9',4,.05);
}
function thyroid(m){
 const {ell,line,pin,flow}=m;
 line([[0,-1.65,-.27],[0,1.52,-.27]],.39,'#c9d1cb');
 for(let j=0;j<12;j++)ell([0,-1.48+j*.24,-.27],[.43,.045,.42],'#e1e4d7');
 for(const side of [-1,1]){
  ell([side*.64,.14,-.03],[.52,1.14,.54],'#cf9b70','base',taper,side===1?.8:0,.55,'#e8b98c','#f1d3a9');
 }
 ell([.64,.14,-.12],[.38,.87,.29],'#e2b284','base',taper);ell([0,-.25,.12],[.65,.27,.30],'#d4a077');
 for(let i=0;i<12;i++){const a=i*2.4,y=-.70+(i%6)*.24,x=.64+.24*Math.cos(a);ell([x,y,.10+.045*Math.sin(a)],[.104,.11,.105],'#e5ba78');ell([x,y,.185],[.064,.066,.04],'#fcdf9d');}
 pin('Thùy phải',[-.65,.51,.55],'Tạo hormone giáp; nằm cạnh khí quản.');
 pin('Thùy trái',[.88,.60,.43],'Có các nang tuyến giáp chứa chất keo.');
 pin('Eo tuyến',[0,-.24,.45],'Nối hai thùy trước khí quản.');
 pin('Nang giáp',[.62,.03,.31],'Tế bào nang tổng hợp hormone T3/T4; cấu trúc vi thể được phóng đại.');
 pin('Khí quản',[.01,1.42,.18],'Ống dẫn khí phía sau tuyến giáp, không phải tuyến giáp.');
 flow([[.62,.03,.25],[.68,.24,.45],[1.2,.48,.54],[1.48,.62,.53]],'#bba1de',5,.048);
}
function esophagus(m){
 const {sweep,ell,pin,flow,motion}=m;
 const p=[[0,1.65,0],[-.09,1.1,0],[-.06,.55,0],[.04,-.08,0],[.09,-.72,0],[.26,-1.34,0],[.48,-1.57,0]];
 sweep(p,t=>.35+.025*Math.cos(t*TAU*5),'#cf9a89','esophagus',.77,.37,'#e1ae94','#f0cfaf');
 for(const x of [-.13,.02,.16])m.line(p.map(v=>[v[0]+x,v[1],-.17]),.029,'#ae776f','esophagus');
 ell([0,1.54,-.04],[.40,.11,.35],'#d2a188','esophagus',null,.75,.73);
 ell([.31,-1.33,-.02],[.39,.13,.34],'#d2a188','esophagus',null,.75,.73);
 pin('Cơ thắt trên',[0,1.50,.38],'Phối hợp với quá trình nuốt.');
 pin('Niêm mạc',[.02,.85,.08],'Lớp lót bảo vệ và giảm ma sát.');
 pin('Lớp cơ',[.37,.18,.16],'Cơ vòng và cơ dọc co lần lượt tạo sóng nhu động.');
 pin('Lòng thực quản',[.08,-.51,.22],'Đường đi của thức ăn và nước.');
 pin('Cơ thắt dưới',[.36,-1.29,.39],'Giãn khi thức ăn đến dạ dày, hạn chế trào ngược.');
 flow(p,'#e8be73',3,.11,'esophagus',.6);motion('esophagus','peristalsis',.055);
}
function appendix(m){
 const {ell,sweep,pin,flow}=m;
 ell([-.38,.45,-.13],[.85,1.03,.69],'#d0a08e','base',null,.79,.76,'#b58174','#efd0bb');
 sweep([[-1.56,.65,-.05],[-1.05,.78,-.05],[-.5,.67,-.06]],.28,'#d7ac94','base',.65,.27);
 const p=[[-.31,-.31,0],[-.1,-.76,.0],[.35,-1.07,0],[.88,-1.03,.0],[1.10,-1.31,0]];
 sweep(p,t=>.205-.035*t,'#d79f91','base',.79,.39,'#c48c84','#f0c5b5');
 for(let i=0;i<9;i++){const q=m.pathAt(p,i/11);ell([q[0],q[1],-.07],[.068,.067,.067],'#a490b7');}
 ell([1.1,-1.31,0],[.168,.17,.168],'#d79f91','base',null,.72,.46);
 pin('Manh tràng',[-.65,.82,.45],'Đoạn đầu đại tràng, nơi ruột thừa xuất phát.');
 pin('Hồi tràng',[-1.26,.76,.32],'Đoạn cuối ruột non đổ vào manh tràng.');
 pin('Gốc ruột thừa',[-.29,-.38,.32],'Nối ruột thừa với manh tràng.');
 pin('Mô lympho',[.35,-1.06,.17],'Các nang lympho tham gia miễn dịch niêm mạc, phóng đại.');
 pin('Đầu tận',[1.12,-1.35,.24],'Đầu kín của ruột thừa; vị trí khác nhau giữa từng người.');
 flow([[-.31,-.31,.13],[-.1,-.76,.13],[.35,-1.07,.13],[.88,-1.03,.13]],'#b6a3d0',5,.035);
}
const builders={heart,brain,lungs,'small-intestine':smallIntestine,'large-intestine':largeIntestine,liver,kidneys,stomach,bladder,pancreas,gallbladder,spleen,thyroid,esophagus,appendix};
export const simulations={
 heart:['Chu kỳ co bóp tim','Hạt xanh: máu ít oxy · Hạt hồng: máu giàu oxy. Dòng chảy minh họa hai đường tuần hoàn; không mô phỏng chính xác thời điểm đóng mở van.'],
 brain:['Truyền tín hiệu thần kinh','Hạt sáng biểu thị tín hiệu truyền qua mạng thần kinh minh họa; não không co bóp toàn khối.'],
 lungs:['Hít vào và thở ra','Phổi nở và thu nhỏ tượng trưng cho thông khí. Hạt sáng thể hiện khí đi trong đường thở, không phải tế bào.'],
 'small-intestine':['Nhu động và hấp thu','Hạt vàng minh họa dịch thức ăn được vận chuyển. Nhung mao phóng đại để quan sát cấu tạo.'],
 'large-intestine':['Nhu động đại tràng','Hạt vàng biểu thị chất bã di chuyển, không phải tốc độ sinh lý thực.'],
 liver:['Dòng máu và dịch mật','Hạt xanh biểu thị dòng máu qua tĩnh mạch cửa; hạt xanh lục biểu thị mật từ gan.'],
 kidneys:['Dòng máu và nước tiểu','Hạt vàng đi trong niệu quản. Hạt hồng minh họa máu đi vào thận; không mô phỏng lọc ở từng nephron.'],
 stomach:['Co bóp và trộn thức ăn','Hạt vàng thể hiện thức ăn được trộn và đẩy về môn vị.'],
 bladder:['Chứa và vận chuyển nước tiểu','Hạt vàng biểu thị nước tiểu từ niệu quản; thành bàng quang thay đổi nhẹ để minh họa khả năng giãn.'],
 pancreas:['Tiết dịch tụy và hormone','Hạt vàng theo ống tụy đến tá tràng; hạt tím minh họa hormone đi vào tuần hoàn.'],
 gallbladder:['Co bóp và dẫn mật','Dịch mật đi qua ống túi mật tới ống mật chủ.'],
 spleen:['Dòng máu qua lách','Hạt hồng và xanh tượng trưng cho máu vào và ra; không biểu thị thành phần máu thực tế.'],
 thyroid:['Tiết hormone','Hạt tím minh họa hormone đi vào máu. Các nang tuyến được phóng đại.'],
 esophagus:['Nhu động khi nuốt','Hạt vàng minh họa viên thức ăn đi xuống. Thành ống co nhẹ tượng trưng cho nhu động.'],
 appendix:['Hoạt động miễn dịch tại niêm mạc','Hạt tím minh họa hoạt động tế bào miễn dịch; ruột thừa không bơm dịch dọc ống.']
};
export function createAnatomy(id){if(!Object.hasOwn(builders,id))throw Error('Unknown organ');const m=maker(id);builders[id](m);return m.model;}
export const modelIds=Object.keys(builders);
export function samplePath(points,t){t=clamp(t,0,1);const l=(points.length-1)*t,i=Math.min(points.length-2,Math.floor(l)),f=l-i,a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];return b.map((v,j)=>.5*((2*v)+(-a[j]+c[j])*f+(2*a[j]-5*v+4*c[j]-d[j])*f*f+(-a[j]+3*v-3*c[j]+d[j])*f*f*f));}
export const sphereGeometry=grid((u,v)=>{const th=PI*(u-.5)*.9999,ph=TAU*v;return[Math.cos(th)*Math.cos(ph),Math.sin(th),Math.cos(th)*Math.sin(ph)];},12,16);
