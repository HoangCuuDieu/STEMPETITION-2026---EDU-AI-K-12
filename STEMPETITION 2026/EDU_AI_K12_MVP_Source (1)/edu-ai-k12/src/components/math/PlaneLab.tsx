import { useRef, useState, type PointerEvent } from "react";
import { Hand, Move, Dot, Minus, Triangle, Undo2, Redo2 } from "lucide-react";

type Point = { x: number; y: number };
type Model = {
  points: Point[];
  edges: [number, number][];
  heights: [number, number, number][];
};
const initial: Model = {
  points: [
    { x: 415, y: 76 },
    { x: 240, y: 330 },
    { x: 690, y: 330 },
  ],
  edges: [
    [0, 1],
    [1, 2],
    [2, 0],
  ],
  heights: [[0, 1, 2]],
};
const modes = [
  { name: "Kéo giấy", icon: Hand },
  { name: "Kéo điểm", icon: Move },
  { name: "Điểm", icon: Dot },
  { name: "Đoạn thẳng", icon: Minus },
  { name: "Tam giác", icon: Triangle },
  { name: "Đường cao", icon: Triangle },
] as const;
type Mode = (typeof modes)[number]["name"];
const names = "ABCDEFGIJKLMNOPQRSTUVWXYZ";
const label = (i: number) => names[i] ?? "P" + (i + 1);
const button =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-violet-50 disabled:opacity-35";

export function PlaneLab() {
  const [model, setModel] = useState(initial);
  const [past, setPast] = useState<Model[]>([]);
  const [future, setFuture] = useState<Model[]>([]);
  const [mode, setMode] = useState<Mode>("Kéo giấy");
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const drag = useRef<{
    pointer: number;
    start: Point;
    offset: Point;
    index: number;
    before: Model;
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
    const start = local(e);
    const node = (e.target as Element).closest("[data-point]");
    const index = node ? Number(node.getAttribute("data-point")) : -1;
    setNotice("");
    if (mode === "Kéo giấy" || mode === "Kéo điểm") {
      if (mode === "Kéo điểm" && index < 0) return;
      drag.current = {
        pointer: e.pointerId,
        start,
        offset,
        index: mode === "Kéo giấy" ? -1 : index,
        before: model,
        moved: false,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (mode === "Điểm") {
      if (index >= 0) return;
      checkpoint(model);
      setModel({
        ...model,
        points: [
          ...model.points,
          { x: (start.x - offset.x) / zoom, y: (start.y - offset.y) / zoom },
        ],
      });
      return;
    }
    if (index < 0) {
      setNotice("Chọn một điểm đã có, hoặc dùng công cụ Điểm để thêm điểm.");
      return;
    }
    if (selected.includes(index)) {
      setNotice("Hãy chọn các điểm khác nhau.");
      return;
    }
    const picks = [...selected, index];
    if (picks.length < (mode === "Đoạn thẳng" ? 2 : 3)) {
      setSelected(picks);
      return;
    }
    const [a, b, c] = picks;
    setSelected([]);
    const [A, B, C] = picks.map((i) => model.points[i]);
    if (
      C &&
      Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) < 0.001
    ) {
      setNotice("Ba điểm phải tạo thành tam giác.");
      return;
    }
    if (mode === "Đường cao") {
      if (
        model.heights.some(
          ([v, j, k]) =>
            v === a && ((b === j && c === k) || (b === k && c === j)),
        )
      )
        return;
      checkpoint(model);
      setModel({ ...model, heights: [...model.heights, [a, b, c]] });
      return;
    }
    const edges: [number, number][] =
      mode === "Tam giác"
        ? [
            [a, b],
            [b, c],
            [c, a],
          ]
        : [[a, b]];
    const added = edges.filter(
      ([i, j]) =>
        !model.edges.some(
          ([v, w]) => (v === i && w === j) || (v === j && w === i),
        ),
    );
    if (added.length) {
      checkpoint(model);
      setModel({ ...model, edges: [...model.edges, ...added] });
    }
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const pos = local(e),
      dx = pos.x - d.start.x,
      dy = pos.y - d.start.y;
    if (d.index < 0) setOffset({ x: d.offset.x + dx, y: d.offset.y + dy });
    else {
      d.moved = true;
      setModel({
        ...d.before,
        points: d.before.points.map((p, i) =>
          i === d.index ? { x: p.x + dx / zoom, y: p.y + dy / zoom } : p,
        ),
      });
    }
  }
  function end() {
    const d = drag.current;
    if (d?.moved) checkpoint(d.before);
    drag.current = null;
  }
  function history(back: boolean) {
    const source = back ? past : future,
      next = source[source.length - 1];
    if (!next) return;
    (back ? setFuture : setPast)((list) => [...list, model]);
    (back ? setPast : setFuture)(source.slice(0, -1));
    setModel(next);
    setSelected([]);
    setNotice("");
  }
  function magnify(value: number) {
    const next = Math.min(3, Math.max(0.5, Math.round(value * 10) / 10));
    setOffset({
      x: 500 - ((500 - offset.x) * next) / zoom,
      y: 210 - ((210 - offset.y) * next) / zoom,
    });
    setZoom(next);
  }
  const hint =
    mode === "Đường cao"
      ? [
          "Chọn đỉnh cần hạ đường cao.",
          "Chọn điểm đầu của đáy.",
          "Chọn điểm cuối của đáy.",
        ][selected.length]
      : mode === "Đoạn thẳng" || mode === "Tam giác"
        ? "Chọn điểm thứ " + (selected.length + 1) + "."
        : "";
  return (
    <section
      aria-label="Bảng vẽ Toán học 2D"
      className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-1 border-b border-indigo-100 p-2">
        {modes.map(({ name, icon: Icon }) => (
          <button
            key={name}
            type="button"
            aria-pressed={mode === name}
            className={
              button + (mode === name ? " bg-violet-100 text-violet-800" : "")
            }
            onClick={() => {
              setMode(name);
              setSelected([]);
              setNotice("");
            }}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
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
          {model.edges.map(([a, b]) => (
            <line
              key={a + "-" + b}
              x1={model.points[a].x}
              y1={model.points[a].y}
              x2={model.points[b].x}
              y2={model.points[b].y}
              stroke="#3148ac"
              strokeWidth="2.5"
            />
          ))}
          {model.heights.map(([a, b, c], i) => {
            const [A, B, C] = [a, b, c].map((j) => model.points[j]);
            const dx = C.x - B.x,
              dy = C.y - B.y,
              len = Math.hypot(dx, dy);
            if (len < 0.01) return null;
            const u = dx / len,
              v = dy / len,
              t = (A.x - B.x) * u + (A.y - B.y) * v,
              x = B.x + t * u,
              y = B.y + t * v;
            const sign = (A.x - x) * -v + (A.y - y) * u >= 0 ? 1 : -1;
            const nx = -v * sign,
              ny = u * sign,
              r = Math.min(12, Math.hypot(A.x - x, A.y - y) / 2);
            return (
              <g key={i} stroke="#08998f" fill="none">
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
                  d={`M${x + r * u} ${y + r * v}l${r * nx} ${r * ny}l${-r * u} ${-r * v}`}
                  strokeWidth="2"
                />
                <circle cx={x} cy={y} r="4" fill="#08998f" />
                <text x={x + 5} y={y + 20} fill="#08736e" stroke="none">
                  {i ? "H" + (i + 1) : "H"}
                </text>
              </g>
            );
          })}
          {model.points.map((p, i) => (
            <g key={i} data-point={i}>
              <circle cx={p.x} cy={p.y} r="13" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r="5"
                fill={selected.includes(i) ? "#9333ea" : "#3067d7"}
              />
              <text x={p.x + 7} y={p.y - 8} fill="#203575" fontSize="18">
                {label(i)}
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
      {(notice || hint) && (
        <p
          role="status"
          className="absolute bottom-2 left-2 max-w-[62%] rounded-lg bg-white/95 px-2 py-1 text-xs text-indigo-900"
        >
          {notice || hint}
        </p>
      )}
    </section>
  );
}
