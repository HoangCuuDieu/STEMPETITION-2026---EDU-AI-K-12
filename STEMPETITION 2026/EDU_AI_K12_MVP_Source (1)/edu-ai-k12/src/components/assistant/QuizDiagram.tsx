type Point = {id: string; x: number; y: number; label?: string};
type Segment = {from: string; to: string; label?: string};
type RightAngle = {vertex: string; from: string; to: string};
type Circle = {center: string; radius: number; label?: string};
type Label = {x: number; y: number; text: string};

export type Diagram = {
  kind: 'diagram';
  caption: string;
  points: Point[];
  segments?: Segment[];
  rightAngles?: RightAngle[];
  circles?: Circle[];
  labels?: Label[];
};

const coordinate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
const text = (value: unknown): value is string => typeof value === 'string' && value.length <= 100;

function readDiagram(value: unknown): Diagram | null {
  if (!value || typeof value !== 'object') return null;
  const diagram = value as Diagram;
  if (diagram.kind !== 'diagram' || !text(diagram.caption) ||
      !Array.isArray(diagram.points) || diagram.points.length < 1 || diagram.points.length > 24) return null;
  if (!diagram.points.every(point => point && typeof point.id === 'string' &&
    /^[A-Za-z0-9_-]{1,12}$/.test(point.id) && coordinate(point.x) && coordinate(point.y) &&
    (point.label === undefined || text(point.label)))) return null;
  const ids = new Set(diagram.points.map(point => point.id));
  if (ids.size !== diagram.points.length) return null;
  const known = (id:unknown): id is string => typeof id==='string' && ids.has(id);
  if (diagram.segments !== undefined && (!Array.isArray(diagram.segments) || diagram.segments.length > 36 ||
    !diagram.segments.every(segment => segment && known(segment.from) && known(segment.to) && segment.from!==segment.to &&
      (segment.label===undefined || text(segment.label))))) return null;
  if (diagram.rightAngles !== undefined && (!Array.isArray(diagram.rightAngles) || diagram.rightAngles.length > 12 ||
    !diagram.rightAngles.every(angle => angle && known(angle.vertex) && known(angle.from) && known(angle.to) &&
      new Set([angle.vertex,angle.from,angle.to]).size===3))) return null;
  if (diagram.circles !== undefined && (!Array.isArray(diagram.circles) || diagram.circles.length > 10 ||
    !diagram.circles.every(circle => circle && known(circle.center) && coordinate(circle.radius) && circle.radius>0 && circle.radius<=50 &&
      (circle.label===undefined || text(circle.label))))) return null;
  if (diagram.labels !== undefined && (!Array.isArray(diagram.labels) || diagram.labels.length > 24 ||
    !diagram.labels.every(label => label && coordinate(label.x) && coordinate(label.y) && text(label.text)))) return null;
  return diagram;
}

export function QuizDiagram({figure}: {figure: unknown}) {
  const diagram = readDiagram(figure);
  if (!diagram) return null;
  const points = new Map(diagram.points.map(point=>[point.id,point]));
  return <figure className="mx-auto max-w-md rounded-xl border border-indigo-100 bg-slate-50 p-3">
    <svg viewBox="-9 -9 118 118" role="img" aria-label={diagram.caption || 'Hình minh họa của đề bài'} className="mx-auto h-auto max-h-72 w-full">
      {(diagram.circles ?? []).map((circle,index)=>{
        const center=points.get(circle.center)!;
        return <g key={index}><circle cx={center.x} cy={center.y} r={circle.radius} fill="none" stroke="#6d28d9" strokeWidth=".65"/>
          {circle.label && <text x={center.x} y={center.y-circle.radius-2} fontSize="3.5" textAnchor="middle" fill="#334155">{circle.label}</text>}
        </g>;
      })}
      {(diagram.segments ?? []).map((segment,index)=>{
        const start=points.get(segment.from)!;
        const end=points.get(segment.to)!;
        return <g key={index}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#6d28d9" strokeWidth=".8" strokeLinecap="round"/>
          {segment.label && <text x={(start.x+end.x)/2} y={(start.y+end.y)/2-2} fontSize="3.5" fontWeight="600" textAnchor="middle" fill="#334155" stroke="#f8fafc" strokeWidth="1.4" paintOrder="stroke">{segment.label}</text>}
        </g>;
      })}
      {(diagram.rightAngles ?? []).map((angle,index)=>{
        const vertex=points.get(angle.vertex)!, from=points.get(angle.from)!, to=points.get(angle.to)!;
        const dx1=from.x-vertex.x,dy1=from.y-vertex.y,dx2=to.x-vertex.x,dy2=to.y-vertex.y;
        const length1=Math.hypot(dx1,dy1),length2=Math.hypot(dx2,dy2);
        if (!length1 || !length2 || Math.abs((dx1*dx2+dy1*dy2)/(length1*length2))>.02) return null;
        const size=Math.min(4,length1/3,length2/3), ux=dx1*size/length1,uy=dy1*size/length1,vx=dx2*size/length2,vy=dy2*size/length2;
        return <path key={index} d={`M${vertex.x+ux} ${vertex.y+uy} l${vx} ${vy} l${-ux} ${-uy}`} fill="none" stroke="#475569" strokeWidth=".6"/>;
      })}
      {diagram.points.map(point=><g key={point.id}>
        <circle cx={point.x} cy={point.y} r="1" fill="#6d28d9"/>
        {point.label && <text x={point.x+1.8} y={point.y-1.8} fontSize="3.7" fontWeight="600" fill="#1e293b" stroke="#f8fafc" strokeWidth="1.4" paintOrder="stroke">{point.label}</text>}
      </g>)}
      {(diagram.labels ?? []).map((label,index)=><text key={index} x={label.x} y={label.y} fontSize="3.4" textAnchor="middle" fill="#334155" stroke="#f8fafc" strokeWidth="1.4" paintOrder="stroke">{label.text}</text>)}
    </svg>
    {diagram.caption && <figcaption className="mt-1 text-center text-xs text-slate-600">{diagram.caption}</figcaption>}
  </figure>;
}
