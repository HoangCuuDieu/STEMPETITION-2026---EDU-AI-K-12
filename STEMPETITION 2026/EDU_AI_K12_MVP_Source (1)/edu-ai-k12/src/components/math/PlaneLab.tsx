import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Hand, Move, Dot, Minus, Undo2, Redo2, ChevronUp, TriangleAlert } from "lucide-react";

type Style = { name?: string; color?: string };
type Position = { x: number; y: number };
type Line = [number, number];
type ShapeMode = "Tam giác" | "Hình tròn" | "Hình vuông";
function isShape(mode: string): mode is ShapeMode {
  return mode === "Tam giác" || mode === "Hình tròn" || mode === "Hình vuông";
}
type CircleRule = { kind: "circle"; line: Line; angle: number; track?: Line; diameterEnd?: boolean };
type Rule =
  | CircleRule
  | { kind: "shape"; line: Line; along: number; across: number }
  | { kind: "foot"; vertex: number; line: Line }
  | { kind: "direction"; vertex: number; line: Line; perpendicular: boolean; length: number }
  | { kind: "ratio"; line: Line; t: number; fixed?: boolean }
  | { kind: "intersection"; line: Line; other: Line };
type Point = Position & Style & { rule?: Rule; error?: string; hidden?: boolean };
type Target = "point" | "edge" | "height";
type Model = {
  points: Point[];
  circles: Line[];
  edges: [number, number, Style?][];
  heights: [number, number, number, number, Style?][];
};
const initial: Model = {
  circles: [],
  points: [
    { x: 415, y: 76, name: "A" },
    { x: 240, y: 330, name: "B" },
    { x: 690, y: 330, name: "C" },
    { x: 415, y: 330, name: "H", rule: { kind: "foot", vertex: 0, line: [1, 2] } },
  ],
  edges: [
    [0, 1],
    [1, 2],
    [2, 0],
  ],
  heights: [[0, 1, 2, 3]],
};
function subtract(a: Position, b: Position) {
  return { x: a.x - b.x, y: a.y - b.y };
}
function shapeVertex(a: Position, b: Position, along: number, across: number): Position {
  const { x, y } = subtract(b, a);
  return { x: a.x + x * along + y * across, y: a.y + y * along - x * across };
}
function shapeCorners(mode: ShapeMode, a: Position, b: Position): [number, number][] {
  const right = b.y >= a.y ? 1 : -1;
  return mode === "Tam giác" ? [[1, -0.65], [1, 0.65]] :
    mode === "Hình vuông" ? [[1, right], [0, right]] : [];
}
function circleGeometry(a: Position, b: Position) {
  return { center: interpolate(a, b, 0.5), radius: Math.hypot(b.x - a.x, b.y - a.y) / 2,
    rotation: Math.atan2(b.y - a.y, b.x - a.x) };
}
function circlePoint(center: Position, radius: number, angle: number): Position {
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
}
function circleCrossing(a: Position, b: Position, center: Position, radius: number, target: Position) {
  const delta = subtract(b, a), origin = subtract(a, center);
  const squared = delta.x ** 2 + delta.y ** 2;
  if (squared < 1e-6) return undefined;
  const middle = -(origin.x * delta.x + origin.y * delta.y) / squared;
  const nearest = interpolate(a, b, middle);
  const distanceSquared = (nearest.x - center.x) ** 2 + (nearest.y - center.y) ** 2;
  if (distanceSquared > radius ** 2 + 1e-8) return undefined;
  const span = Math.sqrt(Math.max(0, radius ** 2 - distanceSquared) / squared);
  const first = interpolate(a, b, middle - span), second = interpolate(a, b, middle + span);
  return Math.hypot(first.x - target.x, first.y - target.y) <= Math.hypot(second.x - target.x, second.y - target.y)
    ? first : second;
}
function cross(a: Position, b: Position) {
  return a.x * b.y - a.y * b.x;
}
function interpolate(a: Position, b: Position, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
function project(a: Position, b: Position, target: Position) {
  const direction = subtract(b, a);
  const delta = subtract(target, a);
  const lengthSquared = direction.x ** 2 + direction.y ** 2;
  if (lengthSquared < 1e-6) return null;
  const t = Math.max(0, Math.min(1, (delta.x * direction.x + delta.y * direction.y) / lengthSquared));
  return { position: interpolate(a, b, t), t };
}
function lockAxis(origin: Position, target: Position) {
  return Math.abs(target.x - origin.x) >= Math.abs(target.y - origin.y)
    ? { x: target.x, y: origin.y }
    : { x: origin.x, y: target.y };
}
type DragAxis = "x" | "y";
type PointDrag = {
  anchor: Position;
  pointerAnchor: Position;
  pointer: Position;
  position: Position;
  shift: boolean;
  axis?: DragAxis;
  snap?: number;
};
function rebaseDrag(drag: PointDrag, shift: boolean) {
  if (drag.shift === shift) return;
  drag.shift = shift;
  drag.anchor = drag.position;
  drag.pointerAnchor = drag.pointer;
  drag.axis = undefined;
  drag.snap = undefined;
}
function movePointDrag(drag: PointDrag, pointer: Position, shift: boolean, scale: number, guides: Position[][], neighbors: Position[]) {
  rebaseDrag(drag, shift);
  drag.pointer = pointer;
  const delta = subtract(pointer, drag.pointerAnchor);
  const target = { x: drag.anchor.x + delta.x, y: drag.anchor.y + delta.y };
  if (!shift) return drag.position = target;
  if (!drag.axis && Math.hypot(delta.x, delta.y) * scale < 2) return drag.position;
  const axis = drag.axis ?? (Math.abs(delta.x) >= Math.abs(delta.y) ? "x" : "y");
  drag.axis = axis;
  const fixed = axis === "x" ? "y" : "x";
  let snap = drag.snap;
  if (snap === undefined || Math.abs(target[axis] - snap) * scale > 9) {
    snap = undefined;
    let nearest = 5;
    const candidates = neighbors.map((point) => point[axis]);
    for (const [a, b] of guides) {
      const length = Math.abs(a[fixed] - b[fixed]);
      if (length * scale < 2 || Math.abs(a[axis] - b[axis]) > length * 1e-6) continue;
      candidates.push(a[axis]);
    }
    for (const coordinate of candidates) {
      const distance = Math.abs(target[axis] - coordinate) * scale;
      if (distance <= nearest) {
        snap = coordinate;
        nearest = distance;
      }
    }
  }
  drag.snap = snap;
  return drag.position = { ...drag.anchor, [axis]: snap ?? target[axis] };
}
function intersection(points: Point[], line: Line, other: Line) {
  const [a, b, c, d] = [...line, ...other].map((i) => points[i]);
  const u = subtract(b, a), v = subtract(d, c), delta = subtract(c, a);
  const lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
  if ([a, b, c, d].some((p) => p.error) || Math.min(lu, lv) < 0.001)
    return { error: "Có đường quá ngắn hoặc chưa xác định." };
  const divisor = cross(u, v);
  if (Math.abs(divisor) < lu * lv * 1e-8)
    return { error: "Hai đường song song hoặc trùng nhau." };
  const t = cross(delta, v) / divisor, w = cross(delta, u) / divisor;
  if (Math.max(-t * lu, (t - 1) * lu, -w * lv, (w - 1) * lv) > 4000)
    return { error: "Giao điểm vượt quá giới hạn kéo dài." };
  return { position: interpolate(a, b, t), parameters: [t, w] };
}
function dependencies(rule: Rule): number[] {
  if (rule.kind === "circle" && rule.track) return [...rule.line, ...rule.track];
  if (rule.kind === "foot" || rule.kind === "direction") return [rule.vertex, ...rule.line];
  return rule.kind === "intersection" ? [...rule.line, ...rule.other] : rule.line;
}
function canDrag({ rule }: Point) {
  return !rule || rule.kind === "circle" || (rule.kind === "ratio" && !rule.fixed);
}
function dependsOn(points: Point[], index: number, target: number): boolean {
  const rule = points[index].rule;
  return index === target || !!rule && dependencies(rule).some((i) => dependsOn(points, i, target));
}
function resolve(points: Point[]) {
  const resolved: Point[] = [];
  function get(index: number): Point {
    if (resolved[index]) return resolved[index];
    const p = points[index];
    const rule = p.rule;
    if (!rule) return resolved[index] = p;
    if (rule.kind === "intersection") {
      dependencies(rule).forEach(get);
      const result = intersection(resolved, rule.line, rule.other);
      return resolved[index] = { ...p, ...result.position, error: result.error };
    }
    const [a, b] = rule.line.map(get);
    if (rule.kind === "circle") {
      const { center, radius, rotation } = circleGeometry(a, b);
      const target = circlePoint(center, radius, rotation + rule.angle);
      const track = rule.track?.map(get);
      const position = track ? circleCrossing(track[0], track[1], center, radius, target) : target;
      const error = a.error ?? b.error ?? track?.find((p) => p.error)?.error ??
        (!position ? "Đường thẳng không cắt đường tròn." : undefined);
      return resolved[index] = { ...p, ...(error ? undefined : position), error };
    }
    if (rule.kind === "shape") return resolved[index] = {
      ...p, ...shapeVertex(a, b, rule.along, rule.across), error: a.error ?? b.error,
    };
    const vector = subtract(b, a);
    let error = a.error ?? b.error;
    if (rule.kind === "direction") {
      const vertex = get(rule.vertex);
      const length = Math.hypot(vector.x, vector.y);
      error ??= vertex.error ?? (length < 0.001 ? "Đường chuẩn quá ngắn." : undefined);
      if (error) return resolved[index] = { ...p, error };
      const dx = rule.perpendicular ? -vector.y : vector.x;
      const dy = rule.perpendicular ? vector.x : vector.y;
      return resolved[index] = {
        ...p,
        x: vertex.x + dx * rule.length / length,
        y: vertex.y + dy * rule.length / length,
        error: undefined,
      };
    }
    let t = rule.kind === "ratio" ? rule.t : 0;
    if (rule.kind === "foot") {
      const vertex = get(rule.vertex);
      const delta = subtract(vertex, a), squared = vector.x ** 2 + vector.y ** 2;
      error ??= vertex.error ?? (squared < 1e-6 ? "Đáy đường cao quá ngắn." : undefined);
      if (!error) t = (delta.x * vector.x + delta.y * vector.y) / squared;
    }
    return resolved[index] = { ...p, ...(error ? undefined : interpolate(a, b, t)), error };
  }
  return points.map((_, index) => get(index));
}
function sameLine([a, b]: Line, [c, d]: Line) {
  return (a === c && b === d) || (a === d && b === c);
}
function removeObject(model: Model, kind: Target, index: number): Model {
  const removed = new Set<number>();
  if (kind === "point") removed.add(index);
  if (kind === "height" && model.points[model.heights[index][3]].rule?.kind === "foot") {
    removed.add(model.heights[index][3]);
  }
  let deletedLine: Line | undefined;
  if (kind === "edge") {
    const [a, b] = model.edges[index];
    deletedLine = [a, b];
  }
  let previousSize: number;
  do {
    previousSize = removed.size;
    model.points.forEach(({ rule }, i) => {
      if (!rule) return;
      const lines = rule.kind === "intersection" ? [rule.line, rule.other] :
        rule.kind === "circle" ? (rule.track ? [rule.track] : []) : [rule.line];
      if (dependencies(rule).some((p) => removed.has(p)) ||
          lines.some((line) => line.some((p) => removed.has(p)) ||
            (rule.kind !== "foot" && deletedLine && sameLine(deletedLine, line)))) removed.add(i);
    });
  } while (previousSize !== removed.size);
  const indexes = new Map<number, number>();
  const remap = (i: number) => indexes.get(i)!;
  const line = ([a, b]: Line): Line => [remap(a), remap(b)];
  const points: Point[] = [];
  model.points.forEach((_, i) => { if (!removed.has(i)) indexes.set(i, indexes.size); });
  model.points.forEach((p, i) => {
    if (removed.has(i)) return;
    const rule = p.rule;
    if (!rule) points.push(p);
    else if (rule.kind === "intersection")
      points.push({ ...p, rule: { ...rule, line: line(rule.line), other: line(rule.other) } });
    else if (rule.kind === "foot" || rule.kind === "direction")
      points.push({ ...p, rule: { ...rule, line: line(rule.line), vertex: remap(rule.vertex) } });
    else if (rule.kind === "circle") points.push({ ...p, rule: { ...rule, line: line(rule.line), track: rule.track && line(rule.track) } });
    else points.push({ ...p, rule: { ...rule, line: line(rule.line) } });
  });
  return {
    points,
    circles: model.circles.filter(([a, b]) => indexes.has(a) && indexes.has(b)).map(line),
    edges: model.edges.filter(([a, b], i) => !(kind === "edge" && i === index) &&
      indexes.has(a) && indexes.has(b)).map(([a, b, style]) => [remap(a), remap(b), style]),
    heights: model.heights.filter(([a, b, c, foot], i) =>
      !(kind === "height" && index === i) && [a, b, c, foot].every((p) => indexes.has(p)))
      .map(([a, b, c, foot, style]) => [remap(a), remap(b), remap(c), remap(foot), style]),
  };
}
function AltitudeIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      aria-hidden="true"
    >
      <path d="M2 20h20 M10 14h6v6" />
      <path d="M10 2v18" strokeDasharray="2 1.5" />
    </svg>
  );
}
function ParallelIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 15 15 4 M9 20 20 9" />
    </svg>
  );
}
function ShapesIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="white" stroke="currentColor"
      strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 16 8 3l6 13Z" />
      <circle cx="16" cy="9" r="5" />
      <rect x="9" y="12" width="10" height="10" rx="1" />
    </svg>
  );
}
const modes = [
  { name: "Kéo giấy", icon: Hand },
  { name: "Kéo đối tượng", icon: Move },
  { name: "Điểm", icon: Dot },
  { name: "Đoạn thẳng", icon: Minus },
  { name: "Tam giác", icon: ShapesIcon },
  { name: "Hình tròn", icon: Dot },
  { name: "Hình vuông", icon: ShapesIcon },
  { name: "Vuông góc", icon: AltitudeIcon },
  { name: "Trung điểm", icon: Dot },
  { name: "Song song", icon: ParallelIcon },
] as const;
type Mode = (typeof modes)[number]["name"];
const names = "ABCDEFGIJKLMNOPQRSTUVWXYZ";
const label = (i: number) => names[i] ?? "P" + (i + 1);
const button =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-violet-50 disabled:opacity-35";

export function PlaneLab() {
  const [source, setModel] = useState(initial);
  const model = useMemo(() => ({ ...source, points: resolve(source.points) }), [source]);
  const [past, setPast] = useState<Model[]>([]);
  const [future, setFuture] = useState<Model[]>([]);
  const [mode, setMode] = useState<Mode>("Kéo giấy");
  const [toolMenu, setToolMenu] = useState<Mode | null>(null);
  const directionMode = mode === "Song song";
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [firstLine, setFirstLine] = useState<Line | null>(null);
  const [failed, setFailed] = useState<{ position: Position; error: string } | null>(null);
  const [ratio, setRatio] = useState("");
  const [ratioError, setRatioError] = useState("");
  const [draft, setDraft] = useState("");
  function clearIntersection() {
    setFirstLine(null);
    setFailed(null);
  }
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [menu, setMenu] = useState<{
    index: number;
    kind: Target;
    point?: number;
    x: number;
    y: number;
  } | null>(null);
  const [hintsEnabled, setHintsEnabled] = useState(true);
  const [holdingObject, setHoldingObject] = useState(false);
  const [panel, setPanel] = useState<"actions" | "ratio" | "rename" | "palette">("actions");
  useEffect(() => {
    if (!menu && !firstLine) return;
    function dismiss(event: Event) {
      if (!section.current?.contains(event.target as Node)) setMenu(null);
    }
    function cancel(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(null);
        setFirstLine(null);
        setFailed(null);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", cancel);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", cancel);
    };
  }, [menu, firstLine]);
  const preview = useRef<PointDrag | null>(null);
  const [shift, setShift] = useState(false);
  useEffect(() => {
    function handleShift(event: KeyboardEvent) {
      if (event.key !== "Shift") return;
      const active = document.activeElement;
      if (drag.current && active instanceof HTMLElement &&
          section.current?.contains(active) && active.tagName === "BUTTON") {
        event.preventDefault();
        active.blur();
      }
      setShift(event.shiftKey);
      if (preview.current) rebaseDrag(preview.current, event.shiftKey);
      const point = drag.current?.point;
      if (point) rebaseDrag(point, event.shiftKey);
      if (drag.current?.lineDrag) rebaseDrag(drag.current.lineDrag, event.shiftKey);
    }
    function resetShift() {
      setShift(false);
      if (preview.current) rebaseDrag(preview.current, false);
      const point = drag.current?.point;
      if (point) rebaseDrag(point, false);
    }
    window.addEventListener("keydown", handleShift);
    window.addEventListener("keyup", handleShift);
    window.addEventListener("blur", resetShift);
    return () => {
      window.removeEventListener("keydown", handleShift);
      window.removeEventListener("keyup", handleShift);
      window.removeEventListener("blur", resetShift);
    };
  }, []);
  const [cursor, setCursor] = useState<{
    raw: Position;
    triangle?: Position;
    index: number;
    line: ReturnType<typeof lineFrom>;
    x: number;
    y: number;
    right: number;
    bottom: number;
  } | null>(null);
  function trianglePosition(raw: Position, target: Point | undefined, shift: boolean, scale: number) {
    if (!isShape(mode) || selected.length === 0) {
      preview.current = null;
      return undefined;
    }
    const state = preview.current ??= { anchor: raw, position: target ?? raw, pointer: raw, pointerAnchor: raw, shift };
    const neighbors = selected.map((i) => model.points[i]);
    const guides = existingLines().map((line) => line.map((i) => model.points[i]));
    const result = movePointDrag(state, raw, shift, scale, guides, neighbors);
    if (shift) return result;
    if (target && Math.hypot(result.x - target.x, result.y - target.y) * scale <= 10) {
      state.position = target;
    }
    else {
      const snap = closestLine(result, existingLines().filter(([a, b]) =>
        !model.points[a].error && !model.points[b].error), scale);
      if (snap) state.position = snap.position;
    }
    return state.position;
  }
  function track(e: PointerEvent<SVGSVGElement>) {
    const box = section.current!.getBoundingClientRect(),
      p = local(e);
    const target = (e.target as Element).closest("[data-point]");
    const index = target ? Number(target.getAttribute("data-point")) : -1;
    const raw = { x: (p.x - offset.x) / zoom, y: (p.y - offset.y) / zoom };
    const matrix = e.currentTarget.getScreenCTM()!;
    const triangle = trianglePosition(raw, model.points[index], e.shiftKey, Math.hypot(matrix.a, matrix.b) * zoom);
    setShift(e.shiftKey);
    setCursor({
      raw,
      triangle,
      index,
      line: lineFrom(e.target as Element),
      x: e.clientX - box.left,
      y: e.clientY - box.top,
      right: box.right - e.clientX,
      bottom: box.bottom - e.clientY,
    });
  }
  const section = useRef<HTMLElement>(null);
  function segmentPosition(raw: Position, index: number, shift: boolean) {
    const target = model.points[index];
    const origin = mode === "Đoạn thẳng"
      ? model.points[selected[selected.length - 1]] : undefined;
    if (!shift || !origin) return target ?? raw;
    const locked = lockAxis(origin, target ?? raw);
    return target && locked.x === target.x && locked.y === target.y ? target : locked;
  }
  function getLine(kind: Target, index: number): Line {
    if (kind === "height") {
      const [a, , , foot] = model.heights[index];
      return [a, foot];
    }
    const [a, b] = model.edges[index];
    return [a, b];
  }
  function openMenu(kind: Target, index: number, e: PointerEvent<SVGSVGElement>, point?: number) {
    const box = section.current!.getBoundingClientRect();
    setDraft(kind === "point" ? model.points[index].name ?? label(index) :
      (kind === "edge" ? model.edges[index][2]?.name : model.heights[index][4]?.name) ?? "");
    setRatioError("");
    setPanel("actions");
    setMenu({
      kind, index, point,
      x: Math.max(4, Math.min(e.clientX - box.left + 7, box.width - 244)),
      y: Math.max(4, Math.min(e.clientY - box.top + 7, box.height - 185)),
    });
  }
  function pointName(index: number) {
    return model.points[index].name ?? label(index);
  }
  function orderedLine(line: Line): Line {
    const [a, b] = line;
    return pointName(a).localeCompare(pointName(b), "vi", { numeric: true }) <= 0 ? line : [b, a];
  }
  function lineFrom(target: Element) {
    const height = target.closest("[data-height]");
    const edge = target.closest("[data-edge]");
    if (height) return { kind: "height" as const, index: Number(height.getAttribute("data-height")) };
    if (edge) return { kind: "edge" as const, index: Number(edge.getAttribute("data-edge")) };
    return null;
  }
  function existingLines(): Line[] {
    return [
      ...model.edges.map(([a, b]): Line => [a, b]),
      ...model.heights.map(([a, , , foot]): Line => [a, foot]),
    ];
  }
  function closestCircle(point: Position, scale: number, index = -1) {
    let best: { position: Position; rule: CircleRule } | undefined;
    let distance = 5 / scale;
    for (const line of model.circles) {
      if (line.some((i) => model.points[i].error || dependsOn(model.points, i, index))) continue;
      const [a, b] = line.map((i) => model.points[i]);
      const { center, radius, rotation } = circleGeometry(a, b);
      const gap = Math.abs(Math.hypot(point.x - center.x, point.y - center.y) - radius);
      if (radius < 0.001 || gap > distance) continue;
      distance = gap;
      const angle = Math.atan2(point.y - center.y, point.x - center.x);
      best = { position: circlePoint(center, radius, angle), rule: { kind: "circle", line, angle: angle - rotation } };
    }
    return best;
  }
  function closestLine(point: Position, lines: Line[], scale: number, previous?: Line) {
    let closest: { position: Position; t: number; line: Line } | undefined;
    let shortest = 5;
    for (const pair of lines) {
      const line = orderedLine(pair);
      const [a, b] = line.map((i) => model.points[i]);
      const snap = project(a, b, point);
      if (!snap) continue;
      const distance = Math.hypot(snap.position.x - point.x, snap.position.y - point.y) * scale;
      if (previous && sameLine(previous, line) && distance <= 9) return { ...snap, line };
      if (distance <= shortest) {
        closest = { ...snap, line };
        shortest = distance;
      }
    }
    return closest;
  }
  function snapToLine(raw: Position, target: NonNullable<ReturnType<typeof lineFrom>>) {
    const line = orderedLine(getLine(target.kind, target.index));
    const projected = project(model.points[line[0]], model.points[line[1]], raw);
    if (!projected) return null;
    return { ...projected, line };
  }
  function nextName(foot = false) {
    const used = new Set(model.points.map((p, i) => p.name ?? label(i)));
    let n = 0;
    const candidate = (i: number) => foot ? (i ? "H" + (i + 1) : "H") : label(i);
    while (used.has(candidate(n))) n++;
    return candidate(n);
  }
  function addPoint(position: Position, rule: Rule) {
    checkpoint(model);
    setModel({ ...model, points: [...model.points, { ...position, name: nextName(), rule }] });
    setMenu(null);
    clearIntersection();
  }
  function editObject(style: Style | null) {
    if (!menu) return;
    const { index, kind } = menu;
    checkpoint(model);
    if (!style) {
      setModel(removeObject(model, kind, index));
      setSelected([]);
    } else if (kind === "edge") {
      const edges = model.edges.slice();
      const [a, b, previous] = edges[index];
      edges[index] = [a, b, { ...previous, ...style }];
      setModel({ ...model, edges });
    } else if (kind === "height") {
      const heights = model.heights.slice();
      const [a, b, c, foot, previous] = heights[index];
      heights[index] = [a, b, c, foot, { ...previous, ...style }];
      setModel({ ...model, heights });
    } else {
      setModel({ ...model, points: model.points.map((p, i) => i === index ? { ...p, ...style } : p) });
    }
    setMenu(null);
  }
  const drag = useRef<{
    pointer: number;
    start: Point;
    screen: Point;
    kind: Target;
    offset: Point;
    index: number;
    before: Model;
    point?: PointDrag;
    guides: Line[];
    neighbors: number[];
    attachment?: Extract<Rule, { kind: "ratio" }> | CircleRule;
    lineDrag?: PointDrag;
    circle?: number;
    moved: boolean;
  } | null>(null);

  function checkpoint(before: Model) {
    setPast((list) => [...list.slice(-79), before]);
    setFuture([]);
  }
  function local(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM()!;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.tagName === "BUTTON" && section.current?.contains(active)) {
      active.blur();
    }
    setToolMenu(null);
    track(e);
    if (menu?.point !== undefined) {
      setMenu(null);
      return;
    }
    const start = local(e);
    const node = (e.target as Element).closest("[data-point]");
    const edgeNode = (e.target as Element).closest("[data-edge]");
    const heightNode = (e.target as Element).closest("[data-height]");
    let index = node ? Number(node.getAttribute("data-point")) : -1;
    setMenu(null);
    setNotice("");
    setFailed(null);
    const raw = { x: (start.x - offset.x) / zoom, y: (start.y - offset.y) / zoom };
    const rim = (e.target as Element).closest("[data-circle]");
    const lineTarget = lineFrom(e.target as Element);
    if (mode === "Điểm" && !firstLine && index < 0) {
      const matrix = e.currentTarget.getScreenCTM()!;
      const hit = closestCircle(raw, Math.hypot(matrix.a, matrix.b) * zoom);
      if (hit) {
        if (lineTarget) {
          const track = getLine(lineTarget.kind, lineTarget.index);
          const [a, b] = hit.rule.line.map((i) => model.points[i]);
          const { center, radius, rotation } = circleGeometry(a, b);
          const crossing = circleCrossing(model.points[track[0]], model.points[track[1]], center, radius, raw);
          if (!crossing) {
            setFailed({ position: raw, error: "Đường thẳng không cắt đường tròn." });
            return;
          }
          addPoint(crossing, { ...hit.rule, track, angle: Math.atan2(crossing.y - center.y, crossing.x - center.x) - rotation });
        } else addPoint(hit.position, hit.rule);
        return;
      }
    }
    if (mode === "Trung điểm") {
      if (!lineTarget) {
        setNotice("Chọn một đoạn thẳng để lấy trung điểm.");
        return;
      }
      const line = getLine(lineTarget.kind, lineTarget.index);
      const [a, b] = line.map((i) => model.points[i]);
      if (Math.hypot(a.x - b.x, a.y - b.y) < 0.001) {
        setNotice("Đoạn thẳng quá ngắn để lấy trung điểm.");
        return;
      }
      if (model.points.some(({ rule }) =>
        rule?.kind === "ratio" && rule.fixed && sameLine(rule.line, line))) {
        setNotice("Đoạn thẳng này đã có trung điểm.");
        return;
      }
      addPoint(interpolate(a, b, 0.5), { kind: "ratio", line, t: 0.5, fixed: true });
      return;
    }
    if (directionMode) {
      if (selected.length === 0) {
        if (index < 0) setNotice("Chọn một điểm có sẵn trên bảng.");
        else setSelected([index]);
        return;
      }
      if (!lineTarget) {
        if (index >= 0) setSelected([index]);
        else setNotice("Chọn một đoạn thẳng làm đường chuẩn.");
        return;
      }
      const vertex = selected[0];
      const line = getLine(lineTarget.kind, lineTarget.index);
      const [a, b] = line.map((i) => model.points[i]);
      if (Math.hypot(a.x - b.x, a.y - b.y) < 0.001) {
        setNotice("Đường chuẩn quá ngắn.");
        return;
      }
      const rule: Rule = { kind: "direction", vertex, line, perpendicular: false, length: 120 };
      const points = resolve([...model.points, { ...model.points[vertex], name: nextName(), rule }]);
      checkpoint(model);
      setModel({ ...model, points, edges: [...model.edges, [vertex, points.length - 1]] });
      setSelected([]);
      return;
    }
    if (mode === "Điểm" && (firstLine || (lineTarget && index < 0))) {
      if (!lineTarget) return;
      const line = getLine(lineTarget.kind, lineTarget.index);
      if (firstLine) {
        const result = intersection(model.points, firstLine, line);
        if (result.position) addPoint(result.position, { kind: "intersection", line: firstLine, other: line });
        else setFailed({ position: raw, error: result.error });
      } else {
        const snap = snapToLine(raw, lineTarget);
        if (!snap) {
          setNotice("Đoạn thẳng quá ngắn để thêm điểm.");
          return;
        }
        const point = model.points.length;
        addPoint(snap.position, { kind: "ratio", line: snap.line, t: snap.t });
        setRatio(snap.t === 0.5 ? "1:2" : String(snap.t) + ":1");
        openMenu(lineTarget.kind, lineTarget.index, e, point);
      }
      return;
    }
    if (mode === "Kéo giấy" || mode === "Kéo đối tượng") {
      if (
        mode === "Kéo đối tượng" &&
        index < 0 &&
        !edgeNode &&
        !heightNode && !rim
      )
        return;
      drag.current = {
        pointer: e.pointerId,
        circle: mode === "Kéo đối tượng" && rim && !node ? Number(rim.getAttribute("data-circle")) : undefined,
        start,
        kind: node
          ? "point"
          : heightNode
            ? "height"
            : edgeNode
              ? "edge"
              : "point",
        screen: { x: e.clientX, y: e.clientY },
        offset,
        index:
          mode === "Kéo giấy"
            ? -1
            : node
              ? index
              : heightNode
                ? Number(heightNode.getAttribute("data-height"))
                : edgeNode
                  ? Number(edgeNode.getAttribute("data-edge"))
                  : index,
        before: model,
        point: mode === "Kéo đối tượng" && index >= 0 && canDrag(model.points[index])
          ? { anchor: model.points[index], position: model.points[index],
              pointerAnchor: raw, pointer: raw, shift: e.shiftKey }
          : undefined,
        guides: existingLines().filter((line) => line.every((i) =>
          !model.points[i].error && !dependsOn(model.points, i, index))),
        neighbors: existingLines().flatMap(([a, b]) => a === index ? [b] : b === index ? [a] : [])
          .filter((i) => !model.points[i].error && !dependsOn(model.points, i, index)),
        moved: false,
      };
      setHoldingObject(mode === "Kéo đối tượng");
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (isShape(mode) && selected.length && preview.current) {
      const first = selected[0];
      const a = model.points[first];
      const position = preview.current.position;
      if (Math.hypot(position.x - a.x, position.y - a.y) < 0.001) {
        setNotice("Đưa chuột ra xa điểm đầu để dựng hình.");
        return;
      }
      const points = [...model.points];
      const append = (position: Position, rule?: Rule, foot = false) => {
        const used = new Set(points.map((p, i) => p.name ?? label(i)));
        let i = 0;
        const name = () => foot ? (i === 0 ? "H" : "H" + (i + 1)) : label(i);
        while (used.has(name())) i++;
        return points.push({ ...position, name: name(), rule }) - 1;
      };
      const matrix = e.currentTarget.getScreenCTM()!;
      const guide = !e.shiftKey && index < 0
        ? closestLine(position, existingLines().filter(([a, b]) =>
          !model.points[a].error && !model.points[b].error), Math.hypot(matrix.a, matrix.b) * zoom)
        : undefined;
      const control = index >= 0 &&
        Math.hypot(position.x - model.points[index].x, position.y - model.points[index].y) < 1e-6
        ? index : append(position, guide ? { kind: "ratio", line: guide.line, t: guide.t } : undefined, mode === "Tam giác");
      const corners = shapeCorners(mode, a, points[control]).map(([along, across]) =>
        append(shapeVertex(a, points[control], along, across), { kind: "shape", line: [first, control], along, across }));
      checkpoint(model);
      if (mode === "Tam giác") {
        const [b, c] = corners;
        setModel({ ...model, points, edges: [...model.edges, [first, b], [b, c], [c, first]],
          heights: [...model.heights, [first, b, c, control]] });
      } else if (mode === "Hình vuông") {
        const [c, d] = corners;
        setModel({ ...model, points, edges: [...model.edges, [first, control], [control, c], [c, d], [d, first]] });
      } else {
        setModel({ ...model, points, circles: [...model.circles, [first, control]] });
      }
      preview.current = null;
      setSelected([]);
      return;
    }
    const snap = (mode === "Đoạn thẳng" || isShape(mode)) && index < 0 && lineTarget &&
      (!e.shiftKey || selected.length === 0)
      ? snapToLine(raw, lineTarget) : null;
    if (snap && (snap.t === 0 || snap.t === 1)) index = snap.line[snap.t];
    const position = snap?.position ?? (mode === "Tam giác" ? preview.current?.position : undefined) ??
      segmentPosition(raw, index, e.shiftKey);
    const origin = model.points[selected[selected.length - 1]];
    if ((mode === "Đoạn thẳng" || mode === "Tam giác") && origin) {
      if (Math.hypot(position.x - origin.x, position.y - origin.y) < 0.001) {
        setNotice("Chọn điểm thứ hai khác điểm đầu.");
        return;
      }
      if (!snap && index >= 0 && Math.hypot(position.x - model.points[index].x,
        position.y - model.points[index].y) > 1e-6) index = -1;
    }
    let working = model;
    const base =
      mode === "Vuông góc" && selected.length > 0 && lineTarget
        ? getLine(lineTarget.kind, lineTarget.index)
        : undefined;
    if (index < 0 && !base) {
      if (mode === "Vuông góc") {
        setNotice(selected.length ? "Chọn đường chuẩn hoặc hai đầu mút." : "Chọn điểm cần hạ đường vuông góc.");
        return;
      }
      index = model.points.length;
      working = {
        ...model,
        points: [
          ...model.points,
          {
            ...position,
            name: nextName(),
            ...(snap && { rule: { kind: "ratio", line: snap.line, t: snap.t } as const }),
          },
        ],
      };
    }
    if (mode === "Điểm") {
      if (working !== model) {
        checkpoint(model);
        setModel(working);
      }
      return;
    }
    const picks = base ? [selected[0], base[0], base[1]] : [...selected, index];
    if (mode === "Vuông góc" && !base && selected.includes(index)) {
      setNotice("Chọn đường chuẩn khác điểm đã chọn.");
      return;
    }
    if (new Set(picks).size !== picks.length) {
      setNotice("Chọn các điểm khác nhau và một cạnh đáy đối diện đỉnh.");
      return;
    }
    if (picks.length < (mode === "Vuông góc" ? 3 : 2)) {
      if (working !== model) {
        checkpoint(model);
        setModel(working);
      }
      if (mode === "Tam giác") preview.current = null;
      setSelected(picks);
      return;
    }
    const [a, b, c] = picks;
    const [A, B, C] = picks.map((i) => working.points[i]);
    if (
      C &&
      Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) < 0.001
    ) {
      setNotice("Ba điểm phải tạo thành tam giác.");
      return;
    }
    if (mode === "Vuông góc") {
      if (
        model.heights.some(
          ([v, j, k]) =>
            v === a && ((b === j && c === k) || (b === k && c === j)),
        )
      ) {
        setNotice("Đã có đường vuông góc từ điểm này đến đường chuẩn.");
        return;
      }
      setSelected([]);
      checkpoint(model);
      const foot: Point = { x: A.x, y: A.y, name: nextName(true), rule: { kind: "foot", vertex: a, line: [b, c] } };
      setModel({ ...model, points: resolve([...model.points, foot]),
        heights: [...model.heights, [a, b, c, model.points.length]] });

      return;
    }
    preview.current = null;
    setSelected([]);
    const edges: Line[] = [[a, b]];
    const added = edges.filter(
      ([i, j]) =>
        !model.edges.some(
          ([v, w]) => (v === i && w === j) || (v === j && w === i),
        ),
    );
    if (!added.length) setNotice("Các cạnh này đã có trên bảng.");
    if (added.length) {
      checkpoint(model);
      setModel({ ...working, edges: [...model.edges, ...added] });
    }
  }
  function moveLine(before: Model, line: Line, delta: Position) {
    const [a, b] = line;
    const axis = subtract(before.points[b], before.points[a]);
    const squared = axis.x ** 2 + axis.y ** 2;
    if (squared < 1e-6 || line.some((i) => before.points[i].error ||
        before.points[i].rule?.kind === "intersection")) return null;
    const free = line.filter((i) => !before.points[i].rule);
    if (!free.length) return null;
    const direction = line.find((i) => before.points[i].rule?.kind === "direction");
    const endRule = direction === undefined ? undefined : before.points[direction].rule;
    const translates = free.length === 2 || (endRule?.kind === "direction" && free.includes(endRule.vertex));
    const t = (delta.x * axis.x + delta.y * axis.y) / squared;
    const applied = translates ? delta : { x: axis.x * t, y: axis.y * t };
    const points = resolve(before.points.map((p, i) => free.includes(i)
      ? { ...p, x: p.x + applied.x, y: p.y + applied.y } : p));
    const nextAxis = subtract(points[b], points[a]);
    if (points[a].error || points[b].error || Math.hypot(nextAxis.x, nextAxis.y) < 0.001 ||
        Math.abs(cross(axis, nextAxis)) > 1e-6 * Math.sqrt(squared) * Math.hypot(nextAxis.x, nextAxis.y)) return null;
    return points;
  }
  const [radiusGuide, setRadiusGuide] = useState<{ center: Position; point: Position } | null>(null);
  function dragCirclePoint(before: Model, index: number, target: Position, scale: number, slide: boolean) {
    const original = before.points[index];
    const rule = original.rule?.kind === "circle" ? original.rule : undefined;
    const line = rule?.line ?? before.circles.find((pair) => pair.includes(index));
    if (!line) return undefined;
    const [a, b] = line.map((i) => before.points[i]);
    const { center, radius, rotation } = circleGeometry(a, b);
    if (radius < 0.001) return null;
    const angle = Math.atan2(target.y - center.y, target.x - center.x);
    if (!slide) {
      if (a.rule || b.rule) return null;
      const turn = angle - Math.atan2(original.y - center.y, original.x - center.x);
      const points = resolve(before.points.map((p, i) => line.includes(i)
        ? { ...p, ...circlePoint(center, radius, Math.atan2(p.y - center.y, p.x - center.x) + turn) }
        : p));
      return { ...before, points };
    }
    let position = circlePoint(center, radius, angle);
    if (rule?.track) {
      const crossing = circleCrossing(before.points[rule.track[0]], before.points[rule.track[1]], center, radius, target);
      if (!crossing) return null;
      position = crossing;
    } else {
      let closest = 7 / scale;
      for (const [first, second] of before.edges) {
        const peer = first === index ? second : second === index ? first : -1;
        if (peer < 0) continue;
        const point = before.points[peer];
        if (point.error || Math.abs(Math.hypot(point.x - center.x, point.y - center.y) - radius) > 0.001) continue;
        for (const candidate of [
          { x: 2 * center.x - point.x, y: point.y },
          { x: point.x, y: 2 * center.y - point.y },
          { x: 2 * center.x - point.x, y: 2 * center.y - point.y },
        ]) {
          const distance = Math.hypot(position.x - candidate.x, position.y - candidate.y);
          if (distance > closest || Math.hypot(candidate.x - point.x, candidate.y - point.y) < 0.001) continue;
          closest = distance;
          target = candidate;
        }
      }
      if (closest < 7 / scale) position = target;
    }
    const nextAngle = Math.atan2(position.y - center.y, position.x - center.x);
    if (rule) {
      const points = resolve(before.points.map((p, i) =>
        i === index ? { ...p, rule: { ...rule, angle: nextAngle - rotation } } : p));
      return { ...before, points };
    }

    // Keep the construction diameter separate once a visible endpoint slides.
    const diameter: Line = [before.points.length, before.points.length + 1];
    const points = before.points.map((p, i): Point => {
      if (line.includes(i)) {
        return { ...p, rule: { kind: "circle", line: diameter, diameterEnd: true,
          angle: (i === index ? nextAngle : Math.atan2(p.y - center.y, p.x - center.x)) - rotation } };
      }
      if (p.rule?.kind === "circle" && sameLine(p.rule.line, line)) {
        return { ...p, rule: { ...p.rule, line: diameter } };
      }
      return p;
    });
    points.push({ x: a.x, y: a.y, hidden: true }, { x: b.x, y: b.y, hidden: true });
    return {
      ...before,
      points: resolve(points),
      circles: before.circles.map((pair) => sameLine(pair, line) ? diameter : pair),
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!menu && mode !== "Kéo giấy") track(e);
    if (!d || d.pointer !== e.pointerId) return;
    if (
      (!d.moved &&
        Math.hypot(e.clientX - d.screen.x, e.clientY - d.screen.y) < 4)
    )
      return;
    const pos = local(e),
      dx = pos.x - d.start.x,
      dy = pos.y - d.start.y;
    if (d.circle !== undefined) {
      const line = d.before.circles[d.circle];
      const [a, b] = line.map((i) => d.before.points[i]);
      const { center, radius } = circleGeometry(a, b);
      if (a.rule || b.rule || radius < 0.001) {
        setNotice("Đường tròn có đầu đường kính bị ràng buộc.");
        return;
      }
      const delta = { x: dx / zoom, y: dy / zoom };
      const start = { x: (d.start.x - d.offset.x) / zoom, y: (d.start.y - d.offset.y) / zoom };
      const target = { x: start.x + delta.x, y: start.y + delta.y };
      const distance = Math.hypot(target.x - center.x, target.y - center.y);
      const nextRadius = Math.max(2, radius + distance - Math.hypot(start.x - center.x, start.y - center.y));
      setRadiusGuide(e.shiftKey ? { center, point: circlePoint(center, nextRadius,
        Math.atan2(target.y - center.y, target.x - center.x)) } : null);
      const points = resolve(d.before.points.map((p, i) => {
        if (!line.includes(i)) return p;
        return { ...p, ...(e.shiftKey ? interpolate(center, p, nextRadius / radius) :
          { x: p.x + delta.x, y: p.y + delta.y }) };
      }));
      d.moved = true;
      setModel({ ...d.before, points });
      return;
    }
    if (d.index < 0) setOffset({ x: d.offset.x + dx, y: d.offset.y + dy });
    else {
      const delta = { x: dx / zoom, y: dy / zoom };
      if (d.kind !== "point") {
        const line = getLine(d.kind, d.index);
        if (d.before.circles.some((circle) => {
          const [a, b] = circle.map((i) => d.before.points[i]);
          const { center, radius } = circleGeometry(a, b);
          return line.every((i) => {
            const point = d.before.points[i];
            return Math.hypot(point.x - center.x, point.y - center.y) <= radius + 0.001;
          });
        })) {
          setNotice("Trong hình tròn, hãy kéo điểm.");
          return;
        }
        const matrix = e.currentTarget.getScreenCTM()!;
        const scale = Math.hypot(matrix.a, matrix.b) * zoom;
        const pointer = { x: dx / zoom, y: dy / zoom };
        const zero = { x: 0, y: 0 };
        const state = d.lineDrag ??= { anchor: zero, position: zero, pointer: zero, pointerAnchor: zero, shift: e.shiftKey };
        const offset = movePointDrag(state, pointer, e.shiftKey, scale, [], []);
        const points = moveLine(d.before, line, offset);
        if (!points) {
          setNotice("Không thể kéo đường vì các điểm bị cố định.");
          return;
        }
        d.moved = true;
        setModel({ ...d.before, points });
        return;
      }
      const original = d.before.points[d.index];
      setNotice("");
      const circleMatrix = e.currentTarget.getScreenCTM()!;
      const circlePoints = dragCirclePoint(d.before, d.index,
        { x: original.x + delta.x, y: original.y + delta.y }, Math.hypot(circleMatrix.a, circleMatrix.b) * zoom, e.shiftKey);
      if (circlePoints !== undefined) {
        if (!circlePoints) setNotice(original.rule?.kind === "circle" && original.rule.track
          ? "Đường thẳng không cắt đường tròn." : "Điểm dựng đang cố định hoặc đường tròn quá nhỏ.");
        else {
          d.moved = true;
          setModel(circlePoints);
        }
        return;
      }
      const direction = original.rule;
      if (direction?.kind === "direction") {
        if (!e.shiftKey || d.before.edges.filter(([a, b]) => a === d.index || b === d.index).length !== 1 ||
            d.before.heights.some(([a, b, c, foot]) => [a, b, c, foot].includes(d.index))) {
          setNotice("Giữ Shift để kéo dài đầu mút chưa nối với đường khác.");
          return;
        }
        const vertex = d.before.points[direction.vertex];
        const axis = subtract(original, vertex);
        const length = Math.hypot(axis.x, axis.y);
        if (length < 0.001 || original.error) {
          setNotice("Đường chuẩn chưa xác định.");
          return;
        }
        const nextLength = Math.max(4, length + (delta.x * axis.x + delta.y * axis.y) / length);
        const points = resolve(d.before.points.map((p, i) => i === d.index
          ? { ...p, rule: { ...direction, length: Math.sign(direction.length) * nextLength } } : p));
        d.moved = true;
        setModel({ ...d.before, points });
        return;
      }
      const incident = d.before.edges.filter(([a, b]) => a === d.index || b === d.index);
      if (e.shiftKey && !original.rule && incident.length === 1 &&
          d.before.heights.every(([a, b, c, foot]) => ![a, b, c, foot].includes(d.index))) {
        const [a, b] = incident[0];
        const otherIndex = a === d.index ? b : a;
        const other = d.before.points[otherIndex];
        const rule = other.rule;
        if (rule?.kind === "direction" && rule.vertex === d.index && !other.error) {
          const axis = subtract(other, original);
          const length = Math.hypot(axis.x, axis.y);
          if (length > 0.001) {
            const travel = Math.min(length - 4, (delta.x * axis.x + delta.y * axis.y) / length);
            const position = interpolate(original, other, travel / length);
            const points = resolve(d.before.points.map((p, i) => {
              if (i === d.index) return { ...p, ...position };
              if (i === otherIndex) return { ...p, rule: { ...rule, length: Math.sign(rule.length) * (length - travel) } };
              return p;
            }));
            d.moved = true;
            setModel({ ...d.before, points });
            return;
          }
        }
      }
      const altitude = d.before.heights.find(([vertex]) => vertex === d.index);
      if (altitude && e.shiftKey && !original.rule &&
          d.before.edges.every(([a, b]) => a !== d.index && b !== d.index) &&
          d.before.heights.filter(([a, b, c]) => [a, b, c].includes(d.index)).length === 1) {
        const axis = subtract(original, d.before.points[altitude[3]]);
        const squared = axis.x ** 2 + axis.y ** 2;
        if (squared < 1e-6) {
          setNotice("Đường vuông góc quá ngắn để kéo dài.");
          return;
        }
        const t = Math.max(4 / Math.sqrt(squared) - 1, (delta.x * axis.x + delta.y * axis.y) / squared);
        const points = resolve(d.before.points.map((p, i) =>
          i === d.index ? { ...p, x: p.x + axis.x * t, y: p.y + axis.y * t } : p));
        d.moved = true;
        setModel({ ...d.before, points });
        return;
      }
      if (!d.point) {
        setNotice("Điểm này được cố định theo hình dựng.");
        return;
      }
      const matrix = e.currentTarget.getScreenCTM()!;
      const scale = Math.hypot(matrix.a, matrix.b) * zoom;
      const pointer = { x: (pos.x - offset.x) / zoom, y: (pos.y - offset.y) / zoom };
      const rule = d.before.points[d.index].rule;
      const guides = d.guides.map((line) => line.map((i) => model.points[i]));
      const neighbors = d.neighbors.map((i) => model.points[i]);
      let position: Position;
      let updatedRule = rule;
      if (rule?.kind === "ratio") {
        rebaseDrag(d.point, e.shiftKey);
        d.point.pointer = pointer;
        if (!e.shiftKey) {
          setNotice("Giữ Shift để trượt điểm dọc đoạn.");
          return;
        }
        const delta = subtract(pointer, d.point.pointerAnchor);
        const target = { x: d.point.anchor.x + delta.x, y: d.point.anchor.y + delta.y };
        const snap = project(model.points[rule.line[0]], model.points[rule.line[1]], target);
        if (!snap) return;
        position = snap.position;
        d.point.position = position;
        updatedRule = { ...rule, t: snap.t };
        const hit = closestCircle(position, scale, d.index);
        if (hit) {
          const [a, b] = hit.rule.line.map((i) => model.points[i]);
          const { center, radius, rotation } = circleGeometry(a, b);
          const crossing = circleCrossing(model.points[rule.line[0]], model.points[rule.line[1]], center, radius, target);
          if (crossing) {
            position = crossing;
            d.attachment = { ...hit.rule, track: rule.line,
              angle: Math.atan2(crossing.y - center.y, crossing.x - center.x) - rotation };
          }
        } else d.attachment = undefined;
      } else {
        position = movePointDrag(d.point, pointer, e.shiftKey, scale, guides, neighbors);
        const circle = e.shiftKey ? undefined : closestCircle(position, scale, d.index);
        const snap = e.shiftKey || circle ? undefined : closestLine(position, d.guides, scale, d.attachment?.line);
        d.attachment = circle?.rule ?? (snap ? { kind: "ratio", line: snap.line, t: snap.t } : undefined);
        if (circle || snap) {
          position = (circle ?? snap)!.position;
          d.point.position = position;
        }
      }
      d.moved = true;
      setModel((previous) => ({
        ...previous,
        points: resolve(previous.points.map((p, i) =>
          i === d.index ? { ...p, ...position, rule: updatedRule } : p,
        )),
      }));
    }
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    setRadiusGuide(null);
    const click = Math.hypot(e.clientX - d.screen.x, e.clientY - d.screen.y) < 4;
    if (!d.moved && click && d.index >= 0 && e.type === "pointerup") {
      openMenu(d.kind, d.index, e);
    }
    if (d.moved) {
      setNotice("");
      checkpoint(d.before);
      const attachment = d.attachment;
      if (attachment && e.type === "pointerup") {
        setModel((previous) => ({
          ...previous,
          points: previous.points.map((p, i) => i === d.index ? { ...p, rule: attachment } : p),
        }));
      }
    }
    setHoldingObject(false);
    drag.current = null;
  }
  function history(back: boolean) {
    setMenu(null);
    clearIntersection();
    const source = back ? past : future,
      next = source[source.length - 1];
    if (!next) return;
    (back ? setFuture : setPast)((list) => [...list, model]);
    (back ? setPast : setFuture)(source.slice(0, -1));
    setModel(next);
    preview.current = null;
    setSelected([]);
    setNotice("");
  }
  function magnify(value: number) {
    setMenu(null);
    clearIntersection();
    const next = Math.min(3, Math.max(0.5, Math.round(value * 10) / 10));
    setOffset({
      x: 500 - ((500 - offset.x) * next) / zoom,
      y: 210 - ((210 - offset.y) * next) / zoom,
    });
    setZoom(next);
  }
  const objectType =
    menu?.kind === "edge" || menu?.kind === "height" ? "đường" : "điểm";
  const currentStyle = menu
    ? menu.kind === "edge"
      ? model.edges[menu.index]?.[2]
      : menu.kind === "point"
        ? model.points[menu.index]
        : model.heights[menu.index]?.[4]
    : undefined;
  const lineMenu = menu?.point !== undefined;
  const ratioIndex = menu?.point ?? (menu?.kind === "point" ? menu.index : undefined);
  const ratioPoint = ratioIndex === undefined ? undefined : model.points[ratioIndex];
  const ratioRule = ratioPoint?.rule?.kind === "ratio" && !ratioPoint.rule.fixed ? ratioPoint.rule : undefined;
  const ratioLine = ratioRule ? orderedLine(ratioRule.line) : undefined;
  const field = "w-full rounded-md border border-indigo-200 bg-white px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-400";
  const submit = "w-full rounded-md bg-violet-100 px-2 py-1.5 text-center font-semibold text-violet-800 hover:bg-violet-200";
  const errors = [failed?.error, notice, ...model.points.filter((p) =>
    p.rule?.kind === "intersection" || p.rule?.kind === "circle").map((p) => p.error)].filter(Boolean);
  const error = errors[0];
  const action = "rounded px-2 py-1.5 text-left font-medium hover:bg-violet-50";
  const hint =
    mode === "Trung điểm" ? "Bấm vào đoạn cần lấy trung điểm." :
    directionMode ? (selected.length ? "Chọn đoạn làm đường chuẩn." : "Chọn điểm mà đường mới sẽ đi qua.") :
    mode === "Vuông góc"
      ? [
          "Chọn đỉnh cần hạ đường cao.",
          "Bấm vào cạnh đáy hoặc chọn điểm đầu của đáy.",
          "Chọn điểm cuối của đáy hoặc bấm vào một cạnh để dùng cả cạnh đó.",
        ][selected.length]
      : mode === "Đoạn thẳng" && selected.length === 1
        ? "Chọn điểm thứ 2. Giữ Shift để dựng ngang hoặc dọc."
        : isShape(mode) ? (selected.length ? "Di chuyển chuột rồi bấm để đặt hình." : "Bấm để đặt điểm đầu.")
        : mode === "Đoạn thẳng"
          ? "Chọn điểm thứ " +
            (selected.length + 1) +
            " hoặc bấm lên giấy để tạo điểm."
          : mode === "Điểm"
            ? "Bấm lên giấy hoặc chọn một đoạn thẳng."
            : mode === "Kéo đối tượng"
              ? "Kéo điểm hoặc đoạn. Giữ Shift khi kéo điểm để khóa hướng."
              : "";
  const hintWidth = cursor
    ? Math.min(230, (cursor.x + cursor.right) / 2 - 16)
    : 230;
  const hintOnLeft = cursor && cursor.right < hintWidth + 16;
  function chooseMode(name: Mode) {
    setToolMenu(null);
    setMenu(null);
    clearIntersection();
    preview.current = null;
    setMode(name);
    setSelected([]);
    setNotice("");
  }
  return (
    <section
      ref={section}
      aria-label="Bảng vẽ Toán học 2D"
      className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm"
    >
      <div className="flex select-none flex-wrap items-center gap-1 border-b border-indigo-100 p-2"
        onMouseDown={(event) => {
          if (event.button === 0 && (event.target as Element).closest("button")) event.preventDefault();
        }}>
        {modes.filter(({ name }) => name !== "Trung điểm" && name !== "Song song" && name !== "Hình tròn" && name !== "Hình vuông")
          .map(({ name, icon: Icon }) => {
            const children: Mode[] = name === "Điểm" ? ["Trung điểm"] : name === "Đoạn thẳng" ? ["Song song"] :
              name === "Tam giác" ? ["Tam giác", "Hình tròn", "Hình vuông"] : [];
            const active = mode === name || children.includes(mode);
            const expanded = children.length > 0 && toolMenu === name;
            return (
              <div key={name} className={"relative flex" + (name === "Điểm" ? " min-w-32" : "")}
                onMouseEnter={() => { if (children.length) setToolMenu(name); }}
                onMouseLeave={() => setToolMenu((current) => current === name ? null : current)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setToolMenu(null);
                }}>
                <button type="button" aria-pressed={active} aria-expanded={children.length ? expanded : undefined}
                  className={button + " w-full" + (active ? " bg-violet-100 text-violet-800" : "")}
                  onKeyDown={(e) => { if (e.key === "ArrowDown" && children.length) { e.preventDefault(); setToolMenu(name); } }}
                  onClick={() => { chooseMode(name); if (children.length) setToolMenu(name); }}>
                  <Icon size={17} />
                  {name === "Tam giác" ? "Hình học" : name}
                  {children.length > 0 && <ChevronUp size={13} className={"transition-transform duration-300 motion-reduce:transition-none " +
                    (expanded ? "rotate-180" : "")} />}
                </button>
                {children.length > 0 && (
                  <>
                    <div aria-hidden={!expanded}
                      className={"absolute inset-x-0 top-full z-20 grid min-w-0 transition-[grid-template-rows,transform,opacity] duration-300 ease-out motion-reduce:transition-none " +
                        (expanded ? "translate-y-0 grid-rows-[1fr] opacity-100" :
                          "pointer-events-none -translate-y-1 grid-rows-[0fr] opacity-0")}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="rounded-lg border border-indigo-100 bg-white p-1 shadow-md">
                          {children.map((child) => (
                            <button key={child} type="button" tabIndex={expanded ? 0 : -1}
                              className={button + " w-full whitespace-nowrap px-1"} onClick={() => chooseMode(child)}>
                              {child}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        <div className="ml-auto flex">
          <button
            className={button}
            aria-label="Hoàn tác"
            disabled={!past.length}
            onClick={() => history(true)}
          >
            <Undo2 size={18} />
          </button>
          <button
            className={button}
            aria-label="Làm lại"
            disabled={!future.length}
            onClick={() => history(false)}
          >
            <Redo2 size={18} />
          </button>
        </div>
      </div>
      <svg
        viewBox="0 0 1000 420"
        preserveAspectRatio="xMidYMid meet"
        aria-label="Giấy kẻ ngang và hình dựng"
        className="block w-full touch-none select-none bg-[#fffdf3]"
        style={{
          height: "clamp(320px,57vh,640px)",
          cursor: mode === "Kéo giấy" ? "grab" : "crosshair",
        }}
        onPointerLeave={() => { setCursor(null); preview.current = null; }}
        onPointerEnter={track}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <defs>
          <pattern
            id="plane-rules"
            patternUnits="userSpaceOnUse"
            width="100"
            height={24 * zoom}
            y={offset.y}
          >
            <path d="M0 .5H100" stroke="#bee0f5" />
          </pattern>
        </defs>
        <rect
          width="20000"
          height="20000"
          x="-10000"
          y="-10000"
          fill="url(#plane-rules)"
        />
        <g transform={`translate(${offset.x} ${offset.y}) scale(${zoom})`}>
          {model.edges.map(([a, b, style], i) => !model.points[a].error && !model.points[b].error && (
            <g key={i} data-edge={i}>
              <line
                x1={model.points[a].x}
                y1={model.points[a].y}
                x2={model.points[b].x}
                y2={model.points[b].y}
                stroke="transparent"
                strokeWidth="15"
              />
              <line
                key={a + "-" + b}
                x1={model.points[a].x}
                y1={model.points[a].y}
                x2={model.points[b].x}
                y2={model.points[b].y}
                stroke={firstLine && sameLine(firstLine, [a, b]) ? "#9333ea" : style?.color ?? "#3148ac"}
                strokeWidth="2.5"
              />
              {style?.name && (
                <text
                  x={(model.points[a].x + model.points[b].x) / 2}
                  y={(model.points[a].y + model.points[b].y) / 2 - 6}
                  fill={style.color ?? "#3148ac"}
                >
                  {style.name}
                </text>
              )}
            </g>
          ))}
          {model.heights.map(([a, b, c, foot, line], i) => {
            const [A, B, C] = [a, b, c].map((j) => model.points[j]);
            const dx = C.x - B.x,
              dy = C.y - B.y,
              len = Math.hypot(dx, dy);
            if (len < 0.01 || model.points[foot].error) return null;
            const u = dx / len,
              v = dy / len,
              t = (A.x - B.x) * u + (A.y - B.y) * v,
              x = B.x + t * u,
              y = B.y + t * v;
            const towardBase = t > len / 2 ? -1 : 1;
            const sign = (A.x - x) * -v + (A.y - y) * u >= 0 ? 1 : -1;
            const nx = -v * sign,
              ny = u * sign,
              r = Math.min(12, Math.hypot(A.x - x, A.y - y) / 2);
            return (
              <g
                key={i}
                pointerEvents="none"
                stroke={firstLine && sameLine(firstLine, [a, foot]) ? "#9333ea" : line?.color ?? "#08998f"}
                fill="none"
              >
                <line
                  data-height={i}
                  pointerEvents={mode === "Kéo đối tượng" || mode === "Điểm" || mode === "Đoạn thẳng" || mode === "Trung điểm" || directionMode || mode === "Vuông góc" ? "stroke" : "none"}
                  x1={A.x}
                  y1={A.y}
                  x2={x}
                  y2={y}
                  stroke="transparent"
                  strokeWidth="15"
                />
                {line?.name && (
                  <text
                    x={(A.x + x) / 2 + 5}
                    y={(A.y + y) / 2}
                    stroke="none"
                    fill={line.color ?? "#08998f"}
                  >
                    {line.name}
                  </text>
                )}
                {(t < 0 || t > len) && (
                  <line
                    x1={t < 0 ? B.x : C.x}
                    y1={t < 0 ? B.y : C.y}
                    x2={x}
                    y2={y}
                    strokeDasharray="3 4"
                  />
                )}
                <line
                  x1={A.x}
                  y1={A.y}
                  x2={x}
                  y2={y}
                  strokeWidth="2"
                  strokeDasharray="6 5"
                />
                <path
                  d={`M${x + towardBase * r * u} ${y + towardBase * r * v}l${r * nx} ${r * ny}l${-towardBase * r * u} ${-towardBase * r * v}`}
                  strokeWidth="2"
                />
              </g>
            );
          })}
          {model.points.map((p, index) => {
            if (p.rule?.kind !== "intersection" || p.error) return null;
            const { line, other } = p.rule;
            const { parameters } = intersection(model.points, line, other);
            return [line, other].map((pair, i) => {
              const t = parameters?.[i];
              if (t === undefined || (t >= 0 && t <= 1)) return null;
              const endpoint = model.points[pair[t < 0 ? 0 : 1]];
              return <line key={index + "-" + i} x1={endpoint.x} y1={endpoint.y}
                x2={p.x} y2={p.y} stroke="#7456cf" strokeWidth="2"
                strokeDasharray="6 5" pointerEvents="none" />;
            });
          })}
          {failed && <circle cx={failed.position.x} cy={failed.position.y}
            r="6" fill="#dc2626" pointerEvents="none" className="motion-safe:animate-pulse" />}
          {model.points.map((point, i) => {
            const rule = point.rule;
            if (rule?.kind !== "circle" || !rule.track || point.error) return null;
            const [a, b] = rule.track.map((index) => model.points[index]);
            const projection = project(a, b, point);
            if (!projection || Math.hypot(projection.position.x - point.x, projection.position.y - point.y) < 0.001) return null;
            return <line key={i} x1={projection.position.x} y1={projection.position.y} x2={point.x} y2={point.y}
              stroke="#7456cf" strokeDasharray="6 5" pointerEvents="none" />;
          })}
          {radiusGuide && <g opacity="0.45" pointerEvents="none" stroke="#7456cf" fill="#7456cf">
            <line x1={radiusGuide.center.x} y1={radiusGuide.center.y}
              x2={radiusGuide.point.x} y2={radiusGuide.point.y} strokeDasharray="6 5" />
            <circle cx={radiusGuide.center.x} cy={radiusGuide.center.y} r="4" />
          </g>}
          {model.circles.map(([first, second], index) => {
            const a = model.points[first], b = model.points[second];
            const ends = model.points.filter(({ rule }) =>
              rule?.kind === "circle" && rule.diameterEnd && sameLine(rule.line, [first, second]));
            const [from, to] = ends.length === 2 ? ends : [a, b];
            return !a.error && !b.error && (
              <g key={index} pointerEvents="none" fill="none" stroke="#3148ac">
                <circle data-circle={index} pointerEvents={mode === "Kéo đối tượng" ? "stroke" : "none"}
                  cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2}
                  r={Math.hypot(a.x - b.x, a.y - b.y) / 2} stroke="transparent" strokeWidth="14" />
                <circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2}
                  r={Math.hypot(a.x - b.x, a.y - b.y) / 2} strokeWidth="2.5" />
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeDasharray="6 5" />
              </g>
            );
          })}
          {cursor && selected.length > 0 && isShape(mode) && cursor.triangle && (() => {
            const a = model.points[selected[0]], b = cursor.triangle;
            const corners = shapeCorners(mode, a, b).map(([along, across]) => shapeVertex(a, b, along, across));
            const outline = mode === "Tam giác" ? [a, ...corners] : [a, b, ...corners];
            return (
              <g aria-label="Nét dựng thử" pointerEvents="none" fill="none" stroke="#7456cf" strokeWidth="2">
                {mode === "Hình tròn" ? (
                  <circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2} r={Math.hypot(a.x - b.x, a.y - b.y) / 2} />
                ) : <polygon points={outline.map(({ x, y }) => x + "," + y).join(" ")} />}
                {mode !== "Hình vuông" && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeDasharray="6 5" />}
                <circle cx={b.x} cy={b.y} r="3" fill="#7456cf" />
              </g>
            );
          })()}
          {cursor && mode === "Đoạn thẳng" && selected.length > 0 && (() => {
            const a = model.points[selected[0]];
            const b = (!shift && cursor.index < 0 && cursor.line
              ? snapToLine(cursor.raw, cursor.line)?.position : undefined) ??
              segmentPosition(cursor.raw, cursor.index, shift);
            return <line aria-label="Nét dựng thử" pointerEvents="none" x1={a.x} y1={a.y}
              x2={b.x} y2={b.y} stroke="#7456cf" strokeWidth="2" strokeDasharray="6 4" />;
          })()}
          {model.points.map((p, i) => ({ p, i }))
            .sort((a, b) => Number(!a.p.rule) - Number(!b.p.rule))
            .map(({ p, i }) => !p.hidden && (
            <g key={i} data-point={i} pointerEvents={p.error && mode !== "Kéo đối tượng" ? "none" : undefined}>
              <circle cx={p.x} cy={p.y} r="13" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={p.rule?.kind === "foot" ? 4 : 5}
                className={p.error ? "motion-safe:animate-pulse" : undefined}
                fill={p.error ? "#dc2626" : selected.includes(i) ? "#9333ea" :
                  p.color ?? (p.rule?.kind === "foot" ? "#08998f" : "#3067d7")}
              />
              <text x={p.x + 7} y={p.y + (p.rule?.kind === "foot" ? 20 : -8)}
                fill={p.error ? "#b91c1c" : p.rule?.kind === "foot" ? "#08736e" : "#203575"}
                fontSize={p.rule?.kind === "foot" ? "15" : "18"}>
                {p.name ?? label(i)}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <div className="absolute bottom-2 right-2 flex rounded-xl border border-indigo-100 bg-white shadow-sm">
        <button
          className={button}
          aria-label="Thu nhỏ"
          disabled={zoom <= 0.5}
          onClick={() => magnify(zoom - 0.1)}
        >
          −
        </button>
        <span className="self-center text-xs">{Math.round(zoom * 100)}%</span>
        <button
          className={button}
          aria-label="Phóng to"
          disabled={zoom >= 3}
          onClick={() => magnify(zoom + 0.1)}
        >
          +
        </button>
      </div>
      {menu && (
        <div
          role="group"
          aria-label={lineMenu ? "Thêm điểm trên đường" : panel === "palette" ? "Bảng chọn màu" : "Chỉnh sửa " + objectType}
          style={{ left: menu.x, top: menu.y }}
          className="absolute z-10 grid w-max rounded-lg border border-indigo-100 bg-white p-1 text-sm shadow-lg"
        >
          {ratioRule && ratioLine && panel === "ratio" ? (
            <form className="grid w-44 gap-2 p-2" onSubmit={(e) => {
              e.preventDefault();
              const parts = ratio.trim().replace(/,/g, ".").split(":");
              const [numerator, denominator] = parts.map(Number);
              if (parts.length !== 2 || !parts.every((part) => part.trim()) ||
                  !Number.isFinite(numerator) || !Number.isFinite(denominator) ||
                  denominator <= 0 || numerator < 0 || numerator > denominator) {
                setRatioError("Nhập dạng 1:2, với tử số từ 0 đến mẫu số.");
                return;
              }
              const t = numerator / denominator;
              const storedRatio = ratioLine[0] === ratioRule.line[0] ? t : 1 - t;
              if (storedRatio !== ratioRule.t) {
                if (!lineMenu) checkpoint(model);
                setModel({ ...model, points: model.points.map((p, i) =>
                  i === ratioIndex ? { ...p, rule: { ...ratioRule, t: storedRatio } } : p) });
              }
              setMenu(null);
            }}>
              <label htmlFor="plane-ratio">Tỉ lệ {pointName(ratioLine[0])}:{pointName(ratioLine[1])}</label>
              <input autoFocus id="plane-ratio" value={ratio} onFocus={(e) => e.target.select()}
                onChange={(e) => { setRatio(e.target.value); setRatioError(""); }} className={field} />
              {ratioError && <span role="alert" className="text-xs text-red-700">{ratioError}</span>}
              <button type="submit" className={submit}>{lineMenu ? "Thêm điểm" : "Lưu"}</button>
            </form>
          ) : lineMenu ? (
            <>
              <button type="button" className={action} onClick={() => setPanel("ratio")}>Tỉ lệ</button>
              <button type="button" className={action} onClick={() => {
                setFirstLine(getLine(menu.kind, menu.index));
                setModel({ ...model, points: model.points.slice(0, -1) });
                setPast((list) => list.slice(0, -1));
                setMenu(null);
              }}>Giao điểm</button>
            </>
          ) : panel === "rename" ? (
            <form className="grid w-44 gap-2 p-2" onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim() || menu.kind !== "point") editObject({ name: draft.trim() });
            }}>
              <label htmlFor="plane-name">Tên mới của {objectType}</label>
              <input autoFocus id="plane-name" value={draft} onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft(e.target.value)} className={field} />
              <button type="submit" className={submit}>Lưu</button>
            </form>
          ) : panel === "palette" ? (
            <div className="grid grid-cols-4 gap-1 p-1">
              {[
                "#3067d7",
                "#08998f",
                "#6936bb",
                "#d22c55",
                "#e07500",
                "#509025",
                "#303748",
                "#a46d55",
              ].map((color, i) => (
                <button
                  key={color}
                  autoFocus={i === 0}
                  aria-label={
                    [
                      "Xanh dương",
                      "Xanh ngọc",
                      "Tím",
                      "Đỏ",
                      "Cam",
                      "Xanh lá",
                      "Xám",
                      "Nâu",
                    ][i]
                  }
                  className="h-6 w-6 rounded"
                  style={{ backgroundColor: color }}
                  onClick={() => editObject({ color })}
                />
              ))}
              <label className="col-span-4 relative cursor-pointer text-left">
                Màu khác…
                <input
                  type="color"
                  aria-label="Màu tùy chọn"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  value={currentStyle?.color ?? "#3067d7"}
                  onChange={(e) => editObject({ color: e.target.value })}
                />
              </label>
            </div>
          ) : (
            <>
              <button type="button" className={action} onClick={() => setPanel("rename")}>Đổi tên</button>
              <button type="button" className={action} onClick={() => setPanel("palette")}>
                Đổi màu
              </button>
              {ratioRule && ratioLine && (
                <button type="button" className={action + " text-slate-950"} onClick={() => {
                  const t = ratioLine[0] === ratioRule.line[0] ? ratioRule.t : 1 - ratioRule.t;
                  setRatio(t === 0.5 ? "1:2" : String(t) + ":1");
                  setPanel("ratio");
                }}>Chọn tỉ lệ</button>
              )}
              {(ratioPoint?.rule?.kind === "ratio" || ratioPoint?.rule?.kind === "intersection" || ratioPoint?.rule?.kind === "circle") && (
                <button type="button" className={action} onClick={() => {
                  checkpoint(model);
                  setModel({ ...model, points: model.points.map((point, index) =>
                    index === ratioIndex ? { ...point, rule: undefined, error: undefined } : point) });
                  setMenu(null);
                }}>Tách điểm</button>
              )}
              <button
                className={action + " text-red-700"}
                onClick={() => editObject(null)}
              >
                Xóa {objectType}
              </button>
            </>
          )}
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2 left-2 right-28 flex items-end gap-2">
        <button
          type="button"
          aria-pressed={hintsEnabled}
          onClick={() => setHintsEnabled((value) => !value)}
          className={button + " pointer-events-auto shrink-0 border border-indigo-100 bg-white shadow-sm"}
        >
          {hintsEnabled ? "Tắt gợi ý" : "Bật gợi ý"}
        </button>
        {(error || notice || firstLine) && (
          <p role="status" tabIndex={errors.length > 1 ? 0 : undefined} className={"group pointer-events-auto flex items-center px-2 py-1 text-xs font-semibold " +
            ((error || notice) ? "text-red-700" : "text-violet-800")}>
            {errors.length > 1 && <span className="mr-2 inline-flex items-center gap-1 align-middle">
              <TriangleAlert size="1em" aria-hidden="true" />x{errors.length}
            </span>}
            <span className="relative">
              {errors.length > 1 && (
                <span className="absolute bottom-full left-0 grid w-full grid-rows-[0fr] opacity-0 transition-all duration-200 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus:grid-rows-[1fr] group-focus:opacity-100 motion-reduce:transition-none">
                  <span className="min-h-0 overflow-hidden">
                    {errors.slice(1).map((message, i) => <span key={i} className="block pb-1">{message}</span>)}
                  </span>
                </span>
              )}
              {error || "Chọn đường thứ hai để dựng giao điểm."}
            </span>
          </p>
        )}
      </div>
      {hintsEnabled &&
        cursor &&
        !menu &&
        !holdingObject &&
        !notice && hint && (
          <p
            role="status"
            style={{
              left: hintOnLeft ? undefined : cursor.x + 14,
              right: hintOnLeft ? cursor.right + 14 : undefined,
              top: cursor.bottom < 70 ? undefined : cursor.y + 10,
              bottom: cursor.bottom < 70 ? cursor.bottom + 8 : undefined,
              width: "max-content",
              maxWidth: hintWidth,
              textWrap: "balance",
            }}
            className="pointer-events-none absolute text-xs leading-snug font-semibold text-indigo-900 sm:text-[0.8125rem]"
          >
            {hint}
          </p>
        )}
    </section>
  );
}
