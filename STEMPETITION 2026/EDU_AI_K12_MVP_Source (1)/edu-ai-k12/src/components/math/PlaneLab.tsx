import { useRef, useState, type PointerEvent } from "react";
import { Hand, Move, Dot, Minus, Triangle, Undo2, Redo2 } from "lucide-react";

type Style = { name?: string; color?: string };
type Point = { x: number; y: number } & Style;
type Target = "point" | "foot" | "edge" | "height";
type Model = {
  points: Point[];
  edges: [number, number, Style?][];
  heights: [number, number, number, Style?, Style?][];
};
const initial: Model = {
  points: [
    { x: 415, y: 76, name: "A" },
    { x: 240, y: 330, name: "B" },
    { x: 690, y: 330, name: "C" },
  ],
  edges: [
    [0, 1],
    [1, 2],
    [2, 0],
  ],
  heights: [[0, 1, 2]],
};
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
const modes = [
  { name: "Kéo giấy", icon: Hand },
  { name: "Kéo điểm", icon: Move },
  { name: "Điểm", icon: Dot },
  { name: "Đoạn thẳng", icon: Minus },
  { name: "Tam giác", icon: Triangle },
  { name: "Đường cao", icon: AltitudeIcon },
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
  const [menu, setMenu] = useState<{
    index: number;
    kind: Target;
    x: number;
    y: number;
  } | null>(null);
  const [hintsEnabled, setHintsEnabled] = useState(true);
  const [holdingObject, setHoldingObject] = useState(false);
  const [palette, setPalette] = useState(false);
  const [cursor, setCursor] = useState<{
    paper: Point;
    x: number;
    y: number;
    right: number;
    bottom: number;
  } | null>(null);
  function track(e: PointerEvent<SVGSVGElement>) {
    const box = section.current!.getBoundingClientRect(),
      p = local(e);
    const target = (e.target as Element).closest("[data-point]");
    const paper = target
      ? model.points[Number(target.getAttribute("data-point"))]
      : { x: (p.x - offset.x) / zoom, y: (p.y - offset.y) / zoom };
    setCursor({
      paper,
      x: e.clientX - box.left,
      y: e.clientY - box.top,
      right: box.right - e.clientX,
      bottom: box.bottom - e.clientY,
    });
  }
  const section = useRef<HTMLElement>(null);
  function editObject(style: Style | null) {
    if (!menu) return;
    const { index, kind } = menu;
    checkpoint(model);
    if (kind === "edge") {
      const edges = model.edges.slice();
      if (style) {
        const [a, b, previous] = edges[index];
        edges[index] = [a, b, { ...previous, ...style }];
      } else edges.splice(index, 1);
      setModel({ ...model, edges });
    } else if (kind === "foot" || kind === "height") {
      const heights = model.heights.slice();
      if (style) {
        const height = [...heights[index]] as Model["heights"][number];
        const slot = kind === "foot" ? 3 : 4;
        height[slot] = { ...height[slot], ...style };
        heights[index] = height;
      } else heights.splice(index, 1);
      setModel({ ...model, heights });
    } else if (style) {
      setModel({
        ...model,
        points: model.points.map((p, i) =>
          i === index ? { ...p, ...style } : p,
        ),
      });
    } else {
      const remap = (i: number) => (i > index ? i - 1 : i);
      setModel({
        points: model.points.filter((_, i) => i !== index),
        edges: model.edges
          .filter(([a, b]) => a !== index && b !== index)
          .map(([a, b, style]) => [remap(a), remap(b), style]),
        heights: model.heights
          .filter(([a, b, c]) => a !== index && b !== index && c !== index)
          .map(([a, b, c, foot, line]) => [
            remap(a),
            remap(b),
            remap(c),
            foot,
            line,
          ]),
      });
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
    track(e);
    const start = local(e);
    const node = (e.target as Element).closest("[data-point]");
    const footNode = (e.target as Element).closest("[data-foot]");
    const edgeNode = (e.target as Element).closest("[data-edge]");
    const heightNode = (e.target as Element).closest("[data-height]");
    let index = node ? Number(node.getAttribute("data-point")) : -1;
    setMenu(null);
    setNotice("");
    if (mode === "Kéo giấy" || mode === "Kéo điểm") {
      if (
        mode === "Kéo điểm" &&
        index < 0 &&
        !footNode &&
        !edgeNode &&
        !heightNode
      )
        return;
      drag.current = {
        pointer: e.pointerId,
        start,
        kind: footNode
          ? "foot"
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
            : footNode
              ? Number(footNode.getAttribute("data-foot"))
              : heightNode
                ? Number(heightNode.getAttribute("data-height"))
                : edgeNode
                  ? Number(edgeNode.getAttribute("data-edge"))
                  : index,
        before: model,
        moved: false,
      };
      setHoldingObject(mode === "Kéo điểm");
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    let working = model;
    const base =
      mode === "Đường cao" && selected.length > 0 && edgeNode
        ? model.edges[Number(edgeNode.getAttribute("data-edge"))]
        : undefined;
    if (index < 0 && !base) {
      if (mode === "Đường cao") {
        return;
      }
      index = model.points.length;
      let n = index;
      const used = new Set(model.points.map((p, i) => p.name ?? label(i)));
      while (used.has(label(n))) n++;
      working = {
        ...model,
        points: [
          ...model.points,
          {
            x: (start.x - offset.x) / zoom,
            y: (start.y - offset.y) / zoom,
            name: label(n),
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
    if (mode === "Đường cao" && !base && selected.includes(index)) return;
    if (new Set(picks).size !== picks.length) {
      setNotice("Chọn các điểm khác nhau và một cạnh đáy đối diện đỉnh.");
      return;
    }
    if (picks.length < (mode === "Đoạn thẳng" ? 2 : 3)) {
      if (working !== model) {
        checkpoint(model);
        setModel(working);
      }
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
    if (mode === "Đường cao") {
      if (
        model.heights.some(
          ([v, j, k]) =>
            v === a && ((b === j && c === k) || (b === k && c === j)),
        )
      ) {
        setNotice("Đường cao này đã có. Chọn cạnh đáy khác hoặc đổi công cụ.");
        return;
      }
      setSelected([]);
      checkpoint(model);
      setModel({ ...model, heights: [...model.heights, [a, b, c]] });
      return;
    }
    setSelected([]);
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
      setModel({ ...working, edges: [...model.edges, ...added] });
    }
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!menu && mode !== "Kéo giấy") track(e);
    if (!d || d.pointer !== e.pointerId) return;
    if (
      (d.index >= 0 && d.kind !== "point") ||
      (!d.moved &&
        Math.hypot(e.clientX - d.screen.x, e.clientY - d.screen.y) < 4)
    )
      return;
    const pos = local(e),
      dx = pos.x - d.start.x,
      dy = pos.y - d.start.y;
    if (d.index < 0) setOffset({ x: d.offset.x + dx, y: d.offset.y + dy });
    else {
      d.moved = true;
      setModel({
        ...d.before,
        points: d.before.points.map((p, i) =>
          i === d.index ? { ...p, x: p.x + dx / zoom, y: p.y + dy / zoom } : p,
        ),
      });
    }
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (!d.moved && d.index >= 0 && e.type === "pointerup") {
      const box = section.current!.getBoundingClientRect();
      setPalette(false);
      setMenu({
        index: d.index,
        kind: d.kind,
        x: Math.max(4, Math.min(e.clientX - box.left + 7, box.width - 140)),
        y: Math.max(4, Math.min(e.clientY - box.top + 7, box.height - 150)),
      });
    }
    if (d.moved) checkpoint(d.before);
    setHoldingObject(false);
    drag.current = null;
  }
  function history(back: boolean) {
    setMenu(null);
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
    setMenu(null);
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
        : model.heights[menu.index]?.[menu.kind === "foot" ? 3 : 4]
    : undefined;
  const defaultName =
    menu?.kind === "foot" ? (menu.index ? "H" + (menu.index + 1) : "H") : "";
  const action = "rounded px-2 py-1.5 text-left font-medium hover:bg-violet-50";
  const hint =
    mode === "Đường cao"
      ? [
          "Chọn đỉnh cần hạ đường cao.",
          "Bấm vào cạnh đáy hoặc chọn điểm đầu của đáy.",
          "Chọn điểm cuối của đáy hoặc bấm vào một cạnh để dùng cả cạnh đó.",
        ][selected.length]
      : mode === "Đoạn thẳng" && selected.length === 1
        ? "Chọn điểm thứ 2 hoặc bấm lên giấy để tạo đoạn thẳng."
        : mode === "Đoạn thẳng" || mode === "Tam giác"
          ? "Chọn điểm thứ " +
            (selected.length + 1) +
            " hoặc bấm lên giấy để tạo điểm."
          : mode === "Điểm"
            ? "Bấm để thêm điểm."
            : mode === "Kéo điểm"
              ? "Kéo điểm hoặc bấm để chỉnh sửa."
              : "";
  const hintWidth = cursor
    ? Math.min(145, (cursor.x + cursor.right) / 2 - 16)
    : 145;
  const hintOnLeft = cursor && cursor.right < hintWidth + 16;
  return (
    <section
      ref={section}
      onKeyDown={(e) => {
        if (e.key === "Escape") setMenu(null);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
      }}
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
              setMenu(null);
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
        onPointerLeave={() => setCursor(null)}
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
          {model.edges.map(([a, b, style], i) => (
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
                stroke={style?.color ?? "#3148ac"}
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
          {model.heights.map(([a, b, c, style, line], i) => {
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
            const towardBase = t > len / 2 ? -1 : 1;
            const sign = (A.x - x) * -v + (A.y - y) * u >= 0 ? 1 : -1;
            const nx = -v * sign,
              ny = u * sign,
              r = Math.min(12, Math.hypot(A.x - x, A.y - y) / 2);
            return (
              <g
                key={i}
                pointerEvents="none"
                stroke={line?.color ?? "#08998f"}
                fill="none"
              >
                <line
                  data-height={i}
                  pointerEvents={mode === "Kéo điểm" ? "stroke" : "none"}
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
                <g
                  data-foot={i}
                  pointerEvents={mode === "Kéo điểm" ? "all" : "none"}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r="9"
                    fill="transparent"
                    stroke="none"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="4"
                    fill={style?.color ?? "#08998f"}
                  />
                  <text x={x + 5} y={y + 20} fill="#08736e" stroke="none">
                    {style?.name ?? (i ? "H" + (i + 1) : "H")}
                  </text>
                </g>
              </g>
            );
          })}
          {cursor &&
            selected.length > 0 &&
            (mode === "Tam giác" || mode === "Đoạn thẳng") && (
              <polyline
                aria-label="Nét dựng thử"
                pointerEvents="none"
                points={[
                  ...selected.map((i) => model.points[i]),
                  cursor.paper,
                  ...(selected.length === 2 ? [model.points[selected[0]]] : []),
                ]
                  .map((p) => p.x + "," + p.y)
                  .join(" ")}
                fill="none"
                stroke="#7456cf"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            )}
          {model.points.map((p, i) => (
            <g key={i} data-point={i}>
              <circle cx={p.x} cy={p.y} r="13" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r="5"
                fill={selected.includes(i) ? "#9333ea" : (p.color ?? "#3067d7")}
              />
              <text x={p.x + 7} y={p.y - 8} fill="#203575" fontSize="18">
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
          aria-label={palette ? "Bảng chọn màu" : "Chỉnh sửa " + objectType}
          style={{ left: menu.x, top: menu.y }}
          className="absolute z-10 grid w-max rounded-lg border border-indigo-100 bg-white p-1 text-sm shadow-lg"
        >
          {palette ? (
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
              <button
                autoFocus
                className={action}
                onClick={() => {
                  const name = window.prompt(
                    "Tên mới của " + objectType,
                    currentStyle?.name ?? defaultName,
                  );
                  if (name?.trim()) editObject({ name: name.trim() });
                }}
              >
                Đổi tên
              </button>
              <button className={action} onClick={() => setPalette(true)}>
                Đổi màu
              </button>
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
      <button
        type="button"
        aria-pressed={hintsEnabled}
        onClick={() => setHintsEnabled((value) => !value)}
        className={
          button +
          " absolute bottom-2 left-2 border border-indigo-100 bg-white shadow-sm"
        }
      >
        {hintsEnabled ? "Tắt gợi ý" : "Bật gợi ý"}
      </button>
      {hintsEnabled &&
        cursor &&
        !menu &&
        !holdingObject &&
        (notice || hint) && (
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
            className="pointer-events-none absolute text-[0.4375rem] leading-snug font-semibold text-indigo-900 sm:text-[0.5rem]"
          >
            {notice || hint}
          </p>
        )}
    </section>
  );
}
