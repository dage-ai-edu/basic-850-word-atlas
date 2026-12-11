import { useRef, useState } from "react";
import type { Entry, WordRef } from "../atlas/types";
import { useAtlas } from "../atlas/context";
import { play } from "../lib/audio";
import { cue } from "../lib/sound";
import { useStore } from "../store/store";

export const TOY_WORDS = new Set([
  "come",
  "go",
  "across",
  "between",
  "put",
  "keep",
  "balance",
  "make",
  "drop",
  "clock",
]);

export function hasCoreToy(wordId: string): boolean {
  return TOY_WORDS.has(wordId);
}

/**
 * Interactive dual-watercolor curtain slider comparing two opposite/paired words
 * (e.g. bright <-> dark, clean <-> dirty, come <-> go, give <-> get).
 */
export function OppositeSlider({
  entry,
  pairRef,
  pairEntry,
}: {
  entry: Entry;
  pairRef: WordRef;
  pairEntry?: Entry;
}) {
  const atlas = useAtlas();
  const [pos, setPos] = useState(50);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const leftSrc = atlas.img(entry);
  const rightSrc = atlas.img(pairRef);

  const updateFromClientX = (clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    setPos(Math.round(pct));
  };

  const activeLeft = pos >= 50;

  return (
    <div className="curtain-lab">
      <div
        ref={wrapRef}
        className="curtain-stage"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging.current) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        {rightSrc && (
          <img src={rightSrc} alt={pairRef.word} className="curtain-img" draggable={false} />
        )}
        {leftSrc && (
          <img
            src={leftSrc}
            alt={entry.w}
            className="curtain-img curtain-img-top"
            style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
            draggable={false}
          />
        )}
        <div className="curtain-line" style={{ left: `${pos}%` }}>
          <span className="curtain-knob" aria-hidden="true">
            ↔
          </span>
        </div>
        <span className={`curtain-tag curtain-tag-l ${activeLeft ? "is-hot" : ""}`}>
          {entry.w} · {entry.senses[0]?.zh.split(/[;,，]/)[0]}
        </span>
        <span className={`curtain-tag curtain-tag-r ${!activeLeft ? "is-hot" : ""}`}>
          {pairRef.word} · {pairRef.zh.replace(/^\S+\s+/, "").split(/[;,，]/)[0]}
        </span>
      </div>
      <div className="curtain-ctrl">
        <input
          type="range"
          min={4}
          max={96}
          value={pos}
          aria-label={`左右拖动对比 ${entry.w} 与 ${pairRef.word}`}
          onChange={(e) => setPos(Number(e.target.value))}
        />
        <p className="curtain-caption">
          {activeLeft ? (
            <>
              <strong>{entry.w}</strong>：{entry.tip}
            </>
          ) : (
            <>
              <strong>{pairRef.word}</strong>：{pairEntry?.tip || pairRef.more || pairRef.zh}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * Refined Storybook Watercolor-Atelier Interactive SVG Sandboxes
 */
export function CoreImageToy({ entry }: { entry: Entry }) {
  const atlas = useAtlas();
  const accent = useStore((s) => s.settings.accent);
  const sfx = useStore((s) => s.settings.sfx);

  const celebrate = () => {
    if (sfx) void cue("correct");
    void play(atlas.audio(entry, accent), entry.w, accent);
  };

  switch (entry.id) {
    case "come":
    case "go":
      return <ComeGoToy target={entry.id} onAchieve={celebrate} />;
    case "across":
      return <AcrossToy onAchieve={celebrate} />;
    case "between":
      return <BetweenToy onAchieve={celebrate} />;
    case "put":
      return <PutToy onAchieve={celebrate} />;
    case "keep":
      return <KeepToy onAchieve={celebrate} />;
    case "balance":
      return <BalanceToy onAchieve={celebrate} />;
    case "make":
      return <MakeToy onAchieve={celebrate} />;
    case "drop":
      return <DropToy onAchieve={celebrate} />;
    case "clock":
      return <ClockToy onAchieve={celebrate} />;
    default:
      return null;
  }
}

/** Shared storybook SVG drop-shadow & warm paper vignette defs */
function SharedDefs({ id }: { id: string }) {
  return (
    <defs>
      <filter id={`sh-${id}`} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#2a2117" floodOpacity="0.16" />
      </filter>
      <filter id={`glow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cde7f6" />
        <stop offset="55%" stopColor="#eef7e8" />
        <stop offset="100%" stopColor="#fdf6e3" />
      </linearGradient>
      <linearGradient id={`meadow-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#b9d99b" />
        <stop offset="100%" stopColor="#88b371" />
      </linearGradient>
      <linearGradient id={`wood-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#c78c56" />
        <stop offset="100%" stopColor="#8f5b2d" />
      </linearGradient>
      <radialGradient id={`sun-${id}`} cx="85%" cy="15%" r="48%">
        <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#fde68a" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** Refined stylized storybook child figure */
function StorybookKid({
  x,
  y,
  shirt,
  shorts,
  scale = 1,
  facing = 1,
  pack = false,
}: {
  x: number;
  y: number;
  shirt: string;
  shorts: string;
  scale?: number;
  facing?: 1 | -1;
  pack?: boolean;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * facing}, ${scale})`}>
      <ellipse cx="0" cy="30" rx="14" ry="4" fill="rgba(42,33,23,0.18)" />
      {pack && <rect x="-14" y="-3" width="9" height="17" rx="4" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.2" />}
      {/* Legs */}
      <line x1="-4" y1="18" x2="-6" y2="29" stroke="#f2c4a2" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="4" y1="18" x2="7" y2="29" stroke="#f2c4a2" strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="-6" cy="29.5" rx="4.5" ry="2.4" fill="#5c4938" />
      <ellipse cx="7.5" cy="29.5" rx="4.5" ry="2.4" fill="#5c4938" />
      {/* Shorts & Shirt */}
      <rect x="-8.5" y="10" width="17" height="10" rx="4" fill={shorts} />
      <path d="M-9.5 -2 C-9.5 -6 9.5 -6 9.5 -2 L10.5 12 L-10.5 12 Z" fill={shirt} />
      {/* Arm */}
      <path d="M7 0 Q14 5 11 12" stroke="#f2c4a2" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* Head & Hair */}
      <circle cx="0" cy="-14" r="11.5" fill="#f7cfb0" stroke="#7c563c" strokeWidth="1.2" />
      <path d="M-12 -15 C-12 -27 12 -27 12 -15 C8 -20 -6 -21 -12 -15 Z" fill="#2d231c" />
      {/* Eyes & Smile */}
      <circle cx="3.5" cy="-14" r="1.4" fill="#2d231c" />
      <circle cx="-2.5" cy="-14" r="1.3" fill="#2d231c" />
      <circle cx="6.2" cy="-11.5" r="2" fill="#f4978e" opacity="0.55" />
      <path d="M-1 -9.5 Q2 -7 5 -9.5" stroke="#8a4b38" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  );
}

function ComeGoToy({ target, onAchieve }: { target: "come" | "go"; onAchieve: () => void }) {
  const [dist, setDist] = useState(target === "come" ? 84 : 16);
  const [hit, setHit] = useState(false);

  const onChange = (v: number) => {
    setDist(v);
    const done = target === "come" ? v <= 22 : v >= 78;
    if (done && !hit) {
      setHit(true);
      onAchieve();
    } else if (!done) {
      setHit(false);
    }
  };

  const kidX = 112 + (dist / 100) * 246;
  const kidScale = 1.05 - (dist / 100) * 0.22;
  const near = dist <= 32;
  const far = dist >= 70;
  const facing: 1 | -1 = target === "come" ? -1 : 1;

  return (
    <div className={`toy-box ${hit ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${hit ? "is-ok" : ""}`}>
          {near ? "← 朝说话者靠近 · COME" : far ? "离开家去远方 · GO →" : "拖动滑块改变距离与方向"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="花园小径互动体验 come 与 go">
          <SharedDefs id="cg" />
          <rect width="460" height="250" rx="14" fill="url(#sky-cg)" />
          <rect width="460" height="250" rx="14" fill="url(#sun-cg)" />
          {/* Distant foliage & hills */}
          <path d="M0 155 Q110 118 240 144 T460 135 L460 250 L0 250 Z" fill="#cde3b7" />
          <path d="M0 165 Q160 152 320 162 T460 156 L460 250 L0 250 Z" fill="url(#meadow-cg)" />
          {/* Curved stone garden path */}
          <path d="M74 202 Q230 182 394 172" stroke="#dfd2b8" strokeWidth="36" fill="none" strokeLinecap="round" />
          <path d="M74 202 Q230 182 394 172" stroke="#c8b694" strokeWidth="30" strokeDasharray="16 12" fill="none" strokeLinecap="round" opacity="0.45" />
          {/* Wooden garden gate & hydrangeas on left */}
          <g transform="translate(30, 118)" filter="url(#sh-cg)">
            <rect x="0" y="18" width="12" height="72" rx="3" fill="url(#wood-cg)" />
            <path d="M12 30 Q36 16 56 30 L56 84 L12 84 Z" fill="#b87b48" stroke="#7c4e25" strokeWidth="2" />
            <line x1="26" y1="24" x2="26" y2="84" stroke="#7c4e25" strokeWidth="1.5" />
            <line x1="42" y1="24" x2="42" y2="84" stroke="#7c4e25" strokeWidth="1.5" />
            {/* Pink hydrangea blooms */}
            <circle cx="4" cy="78" r="10" fill="#f9a8d4" />
            <circle cx="14" cy="84" r="8" fill="#fbcfe8" />
          </g>
          {/* Speaker (Mom) waving at the gate */}
          <g transform="translate(86, 154)" filter="url(#sh-cg)">
            <ellipse cx="0" cy="40" rx="16" ry="4.5" fill="rgba(42,33,23,0.18)" />
            <path d="M-14 38 L-10 4 L10 4 L14 38 Z" fill="#6f9268" />
            <path d="M-10 -8 C-10 -12 10 -12 10 -8 L11 6 L-11 6 Z" fill="#fbf3dc" stroke="#d9c6a3" strokeWidth="1.2" />
            <path d="M8 -4 Q22 -12 28 -16" stroke="#f5cbb0" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <circle cx="0" cy="-21" r="12" fill="#f7cfb0" stroke="#7c563c" strokeWidth="1.2" />
            <path d="M-13 -20 C-14 -34 12 -35 12 -22 C6 -26 -6 -25 -13 -20 Z" fill="#4a3122" />
            <circle cx="3.5" cy="-21" r="1.3" fill="#2d231c" />
            <path d="M0 -16.5 Q3 -14.5 6 -16.5" stroke="#8a4b38" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </g>
          {/* Schoolhouse in warm sunlight on right */}
          <g transform="translate(404, 134)" filter="url(#sh-cg)">
            <rect x="-32" y="-6" width="64" height="44" rx="5" fill="#f8e6c2" stroke="#b9935a" strokeWidth="1.8" />
            <polygon points="-38,-6 0,-34 38,-6" fill="#c96b4b" stroke="#8c3f26" strokeWidth="1.8" />
            <rect x="-9" y="14" width="18" height="24" rx="3" fill="#8f5b2d" />
            <circle cx="0" cy="-16" r="5" fill="#fffbeb" stroke="#8c3f26" strokeWidth="1.5" />
          </g>
          {/* Dynamic Distance Arc */}
          <path
            d={`M114 114 Q${(114 + kidX) / 2} 84 ${kidX} 118`}
            stroke={near ? "#1f7a58" : "#c4573a"}
            strokeWidth="2.5"
            strokeDasharray="6 5"
            fill="none"
          />
          <StorybookKid
            x={kidX}
            y={162 - (dist / 100) * 14}
            shirt={target === "come" ? "#f5e1b9" : "#7ca86e"}
            shorts="#5f744c"
            scale={kidScale}
            facing={facing}
            pack={target === "go"}
          />
        </svg>
      </div>
      <div className="toy-controls">
        <span className="toy-hint">
          {target === "come" ? "👈 向左拖动，让叶叶沿花径朝妈妈靠近（come）" : "👉 向右拖动，让孩子背着书包离开家去学校（go）"}
        </span>
        <input type="range" min={10} max={92} value={dist} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
    </div>
  );
}

function AcrossToy({ onAchieve }: { onAchieve: () => void }) {
  const [pos, setPos] = useState(12);
  const [hit, setHit] = useState(false);

  const onChange = (v: number) => {
    setPos(v);
    if (v >= 84 && !hit) {
      setHit(true);
      onAchieve();
    } else if (v < 84) {
      setHit(false);
    }
  };

  const x = 52 + (pos / 100) * 356;
  const archY = 152 - Math.sin((pos / 100) * Math.PI) * 38;

  return (
    <div className={`toy-box ${hit ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${hit ? "is-ok" : ""}`}>
          {hit ? "✓ 已横跨两岸 · Walk ACROSS the bridge!" : "从一岸横穿小桥到彼岸 → across"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="石拱木桥互动体验 across">
          <SharedDefs id="ac" />
          <rect width="460" height="250" rx="14" fill="url(#sky-ac)" />
          <rect width="460" height="250" rx="14" fill="url(#sun-ac)" />
          {/* Distant trees */}
          <circle cx="52" cy="118" r="34" fill="#9bc98d" opacity="0.7" />
          <circle cx="412" cy="112" r="38" fill="#9bc98d" opacity="0.7" />
          {/* Sparkling River */}
          <rect x="100" y="168" width="260" height="82" fill="#5da9e9" />
          <path d="M130 194 Q165 188 200 194 M250 212 Q290 206 330 212 M170 228 Q215 222 260 228" stroke="#dbeafe" strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
          {/* Left & Right grassy banks */}
          <path d="M0 154 Q88 150 116 172 L106 250 L0 250 Z" fill="url(#meadow-ac)" />
          <path d="M460 154 Q372 150 344 172 L354 250 L460 250 Z" fill="url(#meadow-ac)" />
          {/* Arched timber bridge */}
          <g filter="url(#sh-ac)">
            <path d="M92 162 Q230 100 368 162" stroke="#7c4e25" strokeWidth="18" fill="none" strokeLinecap="round" />
            <path d="M92 160 Q230 98 368 160" stroke="#c88e58" strokeWidth="12" fill="none" strokeLinecap="round" />
            {/* Railing posts & top rail */}
            <path d="M96 142 Q230 80 364 142" stroke="#8f5b2d" strokeWidth="4" fill="none" strokeLinecap="round" />
            {[125, 175, 230, 285, 335].map((px) => {
              const t = (px - 92) / 276;
              const py = 160 - Math.sin(t * Math.PI) * 32;
              return <line key={px} x1={px} y1={py} x2={px} y2={py - 18} stroke="#7c4e25" strokeWidth="3" />;
            })}
          </g>
          {/* Glowing crossing arc */}
          <path
            d={`M52 152 Q230 78 ${x} ${archY}`}
            stroke="#f59e0b"
            strokeWidth="3.5"
            strokeDasharray="7 5"
            fill="none"
            filter={hit ? "url(#glow-ac)" : undefined}
          />
          <StorybookKid x={x} y={archY - 22} shirt="#a78bfa" shorts="#475569" scale={0.94} />
          <text x="48" y="226" fontSize="12" fontWeight="700" fill="#1e3a29">此岸</text>
          <text x="386" y="226" fontSize="12" fontWeight="700" fill="#1e3a29">彼岸</text>
        </svg>
      </div>
      <div className="toy-controls">
        <span className="toy-hint">👉 向右拖动，跨越小河走到桥的另一岸</span>
        <input type="range" min={8} max={92} value={pos} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
    </div>
  );
}

function BetweenToy({ onAchieve }: { onAchieve: () => void }) {
  const [slot, setSlot] = useState<"left" | "mid" | "right">("left");

  const pick = (s: "left" | "mid" | "right") => {
    setSlot(s);
    if (s === "mid") onAchieve();
  };

  const kidX = slot === "left" ? 64 : slot === "mid" ? 230 : 396;
  const hit = slot === "mid";

  return (
    <div className={`toy-box ${hit ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${hit ? "is-ok" : ""}`}>
          {hit ? "✓ 刚好落入两者中间 · Sit BETWEEN us!" : "点选位置，把主角坐到两位哥哥姐姐中间"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="公园长椅互动体验 between">
          <SharedDefs id="bt" />
          <rect width="460" height="250" rx="14" fill="url(#sky-bt)" />
          <rect width="460" height="250" rx="14" fill="url(#sun-bt)" />
          <path d="M0 170 Q230 156 460 170 L460 250 L0 250 Z" fill="url(#meadow-bt)" />
          {/* Park bench */}
          <g filter="url(#sh-bt)">
            <rect x="82" y="114" width="296" height="36" rx="8" fill="#c68d57" stroke="#7c4e25" strokeWidth="2" />
            <line x1="82" y1="132" x2="378" y2="132" stroke="#8f5b2d" strokeWidth="2" />
            <rect x="74" y="156" width="312" height="16" rx="6" fill="url(#wood-bt)" />
            <rect x="98" y="172" width="12" height="40" rx="3" fill="#475569" />
            <rect x="350" y="172" width="12" height="40" rx="3" fill="#475569" />
          </g>
          {/* Glowing middle target zone */}
          <rect
            x="194"
            y="84"
            width="72"
            height="92"
            rx="16"
            fill={hit ? "rgba(31,122,88,0.18)" : "rgba(217,130,0,0.14)"}
            stroke={hit ? "#1f7a58" : "#d98200"}
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
          <StorybookKid x={144} y={138} shirt="#a78bfa" shorts="#4b5563" scale={1.02} />
          <StorybookKid x={316} y={138} shirt="#e07a5f" shorts="#57534e" scale={1.02} facing={-1} />
          <StorybookKid x={kidX} y={142} shirt="#7ca86e" shorts="#78716c" scale={0.9} />
        </svg>
      </div>
      <div className="toy-btn-row">
        <button type="button" className={`chip-btn ${slot === "left" ? "is-on" : ""}`} onClick={() => pick("left")}>坐最左边</button>
        <button type="button" className={`chip-btn ${slot === "mid" ? "is-on" : ""}`} onClick={() => pick("mid")}>✨ 坐两人中间 (between)</button>
        <button type="button" className={`chip-btn ${slot === "right" ? "is-on" : ""}`} onClick={() => pick("right")}>坐最右边</button>
      </div>
    </div>
  );
}

function PutToy({ onAchieve }: { onAchieve: () => void }) {
  const [stage, setStage] = useState<"hold" | "placed">("hold");

  const toggle = () => {
    const next = stage === "hold" ? "placed" : "hold";
    setStage(next);
    if (next === "placed") onAchieve();
  };

  const hit = stage === "placed";
  return (
    <div className={`toy-box ${hit ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${hit ? "is-ok" : ""}`}>
          {hit ? "✓ 手已撤开，书稳稳停在桌面 · PUT!" : "点击按钮，把书放到桌面并松手"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="书房桌面互动体验 put" onClick={toggle} style={{ cursor: "pointer" }}>
          <SharedDefs id="pt" />
          <rect width="460" height="250" rx="14" fill="#fbf3e1" />
          {/* Sunlit study window */}
          <rect x="290" y="28" width="130" height="106" rx="8" fill="#e0f2fe" stroke="#b9935a" strokeWidth="5" />
          <line x1="355" y1="28" x2="355" y2="134" stroke="#b9935a" strokeWidth="4" />
          <line x1="290" y1="81" x2="420" y2="81" stroke="#b9935a" strokeWidth="4" />
          {/* Oak Study Table */}
          <g filter="url(#sh-pt)">
            <rect x="44" y="172" width="372" height="20" rx="6" fill="url(#wood-pt)" />
            <rect x="74" y="192" width="16" height="58" fill="#7c4e25" />
            <rect x="370" y="192" width="16" height="58" fill="#7c4e25" />
          </g>
          {/* Target glow outline on desk */}
          <rect x="174" y="156" width="112" height="18" rx="4" fill={hit ? "rgba(31,122,88,0.14)" : "none"} stroke={hit ? "#1f7a58" : "#d98200"} strokeWidth="2" strokeDasharray="5 4" />
          {/* Hardcover Book */}
          <g transform={`translate(230, ${hit ? 158 : 96})`} filter="url(#sh-pt)" style={{ transition: "transform 0.35s cubic-bezier(.22,1,.36,1)" }}>
            <rect x="-50" y="-14" width="100" height="28" rx="5" fill="#2c5f8a" stroke="#1b3f5e" strokeWidth="2" />
            <rect x="-46" y="-8" width="92" height="16" rx="2" fill="#f8f4e8" />
            <rect x="-50" y="-14" width="100" height="10" rx="4" fill="#3a7ca5" />
            {!hit && (
              <g transform="translate(46, -12)">
                <path d="M0 0 Q18 -8 24 8 Q14 14 2 8 Z" fill="#f5cbb0" stroke="#9a6b4c" strokeWidth="1.4" />
              </g>
            )}
          </g>
        </svg>
      </div>
      <div className="toy-btn-row">
        <button type="button" className="btn btn-primary" style={{ height: 36, padding: "0 18px", fontSize: 13 }} onClick={toggle}>
          {hit ? "↺ 重新拿起书" : "👇 放到桌上并松手 (put)"}
        </button>
      </div>
    </div>
  );
}

function KeepToy({ onAchieve }: { onAchieve: () => void }) {
  const [wedged, setWedged] = useState(false);

  const toggle = () => {
    const next = !wedged;
    setWedged(next);
    if (next) onAchieve();
  };

  return (
    <div className={`toy-box ${wedged ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${wedged ? "is-ok" : ""}`}>
          {wedged ? "✓ 抵住风力，持续维持开启 · KEEP!" : "一阵风正要把门吹关，快卡上门挡！"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="木门挡抵住风吹体验 keep" onClick={toggle} style={{ cursor: "pointer" }}>
          <SharedDefs id="kp" />
          <rect width="460" height="250" rx="14" fill="#f8f2e4" />
          {/* Floor */}
          <rect y="202" width="460" height="48" fill="#dec59d" />
          {/* Garden visible through doorway */}
          <rect x="118" y="48" width="136" height="154" fill="url(#sky-kp)" stroke="#7c563c" strokeWidth="6" />
          <rect x="121" y="156" width="130" height="43" fill="url(#meadow-kp)" />
          {/* Animated wind ribbons */}
          <path d="M396 86 Q342 70 294 86" stroke="#60a5fa" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M412 114 Q350 98 298 114" stroke="#93c5fd" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M388 142 Q340 130 300 142" stroke="#60a5fa" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* Blue Wooden Door */}
          <g filter="url(#sh-kp)">
            <polygon
              points={wedged ? "118,48 206,68 206,202 118,202" : "118,48 242,54 242,202 118,202"}
              fill="#4b7ea8"
              stroke="#2c5373"
              strokeWidth="2.5"
            />
            <circle cx={wedged ? 192 : 226} cy="134" r="4.5" fill="#f59e0b" />
          </g>
          {/* Wooden Doorstop Wedge */}
          {wedged && (
            <polygon points="196,202 232,202 232,184" fill="#d97706" stroke="#78350f" strokeWidth="2" filter="url(#sh-kp)" />
          )}
        </svg>
      </div>
      <div className="toy-btn-row">
        <button type="button" className="btn btn-primary" style={{ height: 36, padding: "0 18px", fontSize: 13 }} onClick={toggle}>
          {wedged ? "撤掉门挡" : "🪵 卡上门挡，保持开启 (keep)"}
        </button>
      </div>
    </div>
  );
}

function BalanceToy({ onAchieve }: { onAchieve: () => void }) {
  const [tilt, setTilt] = useState(-22);
  const [hit, setHit] = useState(false);

  const onChange = (v: number) => {
    setTilt(v);
    const ok = Math.abs(v) <= 2;
    if (ok && !hit) {
      setHit(true);
      onAchieve();
    } else if (!ok) {
      setHit(false);
    }
  };

  return (
    <div className={`toy-box ${hit ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${hit ? "is-ok" : ""}`}>
          {hit ? "✓ 指针居中水平 · Keep your BALANCE!" : `当前倾斜 ${tilt > 0 ? "+" : ""}${tilt}°，微调至 0°`}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="木质天平互动体验 balance">
          <SharedDefs id="bl" />
          <rect width="460" height="250" rx="14" fill="url(#sky-bl)" />
          <path d="M0 198 L460 198 L460 250 L0 250 Z" fill="url(#meadow-bl)" />
          {/* Wooden fulcrum stand */}
          <g filter="url(#sh-bl)">
            <rect x="176" y="194" width="108" height="14" rx="5" fill="#7c4e25" />
            <polygon points="230,136 204,196 256,196" fill="url(#wood-bl)" />
            <circle cx="230" cy="136" r="8" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
          </g>
          {/* Equilibrium reference line */}
          <line x1="90" y1="136" x2="370" y2="136" stroke={hit ? "#16a34a" : "#94a3b8"} strokeWidth="1.5" strokeDasharray="5 5" opacity="0.7" />
          {/* Pivoting beam */}
          <g transform={`translate(230, 136) rotate(${tilt})`} filter="url(#sh-bl)">
            <rect x="-142" y="-8" width="284" height="16" rx="8" fill={hit ? "#1f7a58" : "#c78c56"} stroke={hit ? "#14532d" : "#7c4e25"} strokeWidth="2" />
            <circle cx="-116" cy="-24" r="16" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="2" />
            <circle cx="116" cy="-24" r="16" fill="#e07a5f" stroke="#9a3412" strokeWidth="2" />
          </g>
        </svg>
      </div>
      <div className="toy-controls">
        <span className="toy-hint">⚖️ 左右微调重心，让木梁刚好水平不倒</span>
        <input type="range" min={-26} max={26} value={tilt} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
    </div>
  );
}

function MakeToy({ onAchieve }: { onAchieve: () => void }) {
  const [step, setStep] = useState(0);
  const labels = ["① 原始原料（面糊 + 鸡蛋 + 蓝莓）", "② 送入烤箱 180°C 烘焙变化中…", "③ 新成品出炉 · She MADE a cake!"];

  const advance = () => {
    const next = (step + 1) % 3;
    setStep(next);
    if (next === 2) onAchieve();
  };

  return (
    <div className={`toy-box ${step === 2 ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${step === 2 ? "is-ok" : ""}`}>{labels[step]}</span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="厨房烘焙三步体验 make" onClick={advance} style={{ cursor: "pointer" }}>
          <SharedDefs id="mk" />
          <rect width="460" height="250" rx="14" fill="#fdf3e3" />
          <rect y="180" width="460" height="70" fill="#d9b382" />
          {step === 0 && (
            <g transform="translate(230, 152)" filter="url(#sh-mk)">
              <path d="M-126 -10 Q-84 36 -42 -10 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
              <ellipse cx="-84" cy="-10" rx="42" ry="10" fill="#fde68a" stroke="#b45309" strokeWidth="2" />
              <ellipse cx="6" cy="4" rx="18" ry="23" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
              <circle cx="88" cy="4" r="22" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="2" />
              <circle cx="82" cy="0" r="6" fill="#4338ca" />
              <circle cx="94" cy="-2" r="6" fill="#4338ca" />
              <circle cx="88" cy="10" r="6" fill="#4338ca" />
            </g>
          )}
          {step === 1 && (
            <g transform="translate(230, 138)" filter="url(#sh-mk)">
              <rect x="-86" y="-56" width="172" height="106" rx="14" fill="#475569" stroke="#1e293b" strokeWidth="2.5" />
              <rect x="-66" y="-34" width="132" height="66" rx="8" fill="#fb923c" filter="url(#glow-mk)" />
              <ellipse cx="0" cy="14" rx="44" ry="15" fill="#fde047" stroke="#b45309" strokeWidth="2" />
              <circle cx="-46" cy="-44" r="4" fill="#f87171" />
              <circle cx="-28" cy="-44" r="4" fill="#fbbf24" />
            </g>
          )}
          {step === 2 && (
            <g transform="translate(230, 152)" filter="url(#sh-mk)">
              <ellipse cx="0" cy="30" rx="86" ry="14" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
              <rect x="-64" y="-14" width="128" height="44" rx="10" fill="#f3d5b5" stroke="#b07d4f" strokeWidth="2" />
              <path d="M-64 -10 Q-48 4 -32 -10 Q-16 4 0 -10 Q16 4 32 -10 Q48 4 64 -10 L64 -24 L-64 -24 Z" fill="#fff7ed" stroke="#e2c9a6" strokeWidth="1.5" />
              {[-30, -10, 10, 30].map((bx) => (
                <circle key={bx} cx={bx} cy="-26" r="7" fill="#4338ca" />
              ))}
            </g>
          )}
        </svg>
      </div>
      <div className="toy-btn-row">
        <button type="button" className="btn btn-primary" style={{ height: 36, padding: "0 18px", fontSize: 13 }} onClick={advance}>
          {step === 0 ? "🔥 送进烤箱制作" : step === 1 ? "🎂 取出成品蛋糕" : "↺ 重新演示制作过程"}
        </button>
      </div>
    </div>
  );
}

function DropToy({ onAchieve }: { onAchieve: () => void }) {
  const [phase, setPhase] = useState(0);

  const trigger = () => {
    setPhase(1);
    window.setTimeout(() => {
      setPhase(2);
      onAchieve();
    }, 320);
  };

  return (
    <div className={`toy-box ${phase === 2 ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${phase === 2 ? "is-ok" : ""}`}>
          {phase === 2 ? "✓ 一滴水落入碗中荡开涟漪 · A DROP!" : "点击玻璃滴管，观察水滴凝结与坠落"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="玻璃滴管落水体验 drop" onClick={trigger} style={{ cursor: "pointer" }}>
          <SharedDefs id="dr" />
          <rect width="460" height="250" rx="14" fill="#f4efe4" />
          <rect y="190" width="460" height="60" fill="#d6b485" />
          {/* Glass Pipette */}
          <g filter="url(#sh-dr)">
            <path d="M214 44 L246 44 L235 98 L225 98 Z" fill="rgba(255,255,255,0.75)" stroke="#64748b" strokeWidth="2" />
            <line x1="224" y1="52" x2="228" y2="88" stroke="#fff" strokeWidth="2" />
          </g>
          {/* Glass Bowl */}
          <g filter="url(#sh-dr)">
            <path d="M132 162 Q230 226 328 162 Z" fill="rgba(186,230,253,0.65)" stroke="#0284c7" strokeWidth="2.5" />
            <ellipse cx="230" cy="162" rx="98" ry="14" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
          </g>
          {phase !== 2 && (
            <path
              d={`M230 ${phase === 0 ? 100 : 142} C240 ${phase === 0 ? 114 : 156} 240 ${phase === 0 ? 124 : 164} 230 ${phase === 0 ? 124 : 164} C220 ${phase === 0 ? 124 : 164} 220 ${phase === 0 ? 114 : 156} 230 ${phase === 0 ? 100 : 142} Z`}
              fill="#0284c7"
              filter="url(#glow-dr)"
            />
          )}
          {phase === 2 && (
            <>
              <ellipse cx="230" cy="162" rx="28" ry="5" fill="none" stroke="#0284c7" strokeWidth="2.2" />
              <ellipse cx="230" cy="162" rx="58" ry="9" fill="none" stroke="#38bdf8" strokeWidth="1.6" />
              <ellipse cx="230" cy="162" rx="84" ry="12" fill="none" stroke="#7dd3fc" strokeWidth="1.2" />
            </>
          )}
        </svg>
      </div>
      <div className="toy-btn-row">
        <button type="button" className="btn btn-primary" style={{ height: 36, padding: "0 18px", fontSize: 13 }} onClick={trigger}>
          💧 滴下一滴水 (drop)
        </button>
      </div>
    </div>
  );
}

function ClockToy({ onAchieve }: { onAchieve: () => void }) {
  const [offset, setOffset] = useState(0);
  const [hit, setHit] = useState(false);

  const onChange = (v: number) => {
    setOffset(v);
    if (v >= 10 && !hit) {
      setHit(true);
      onAchieve();
    } else if (v < 10) {
      setHit(false);
    }
  };

  const deg2 = offset * 6;

  return (
    <div className={`toy-box ${hit ? "is-hit" : ""}`}>
      <div className="toy-canvas-wrap">
        <span className={`toy-pill ${hit ? "is-ok" : ""}`}>
          {hit ? `✓ 墙钟快了 ${offset} 分钟 · The CLOCK is fast!` : "向右拨动滑块，让墙钟比标准钟走快"}
        </span>
        <svg viewBox="0 0 460 250" className="toy-svg" aria-label="双钟对比体验 The clock is fast">
          <SharedDefs id="cl" />
          <rect width="460" height="250" rx="14" fill="#f7f0e2" />
          {/* Standard Clock */}
          <g transform="translate(142, 138)" filter="url(#sh-cl)">
            <circle r="56" fill="#fffdf7" stroke="#64748b" strokeWidth="5" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
              <line key={a} x1="0" y1="-44" x2="0" y2="-50" stroke="#94a3b8" strokeWidth="2" transform={`rotate(${a})`} />
            ))}
            <line x1="0" y1="0" x2="0" y2="-36" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="0" y1="0" x2="26" y2="0" stroke="#1e293b" strokeWidth="4.2" strokeLinecap="round" />
            <circle r="4" fill="#334155" />
            <text x="0" y="78" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#475569">校准时间 3:00</text>
          </g>
          {/* Fast Wall Clock */}
          <g transform="translate(318, 138)" filter="url(#sh-cl)">
            <circle r="56" fill="#fffdf7" stroke={hit ? "#d97706" : "#8f5b2d"} strokeWidth="6" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
              <line key={a} x1="0" y1="-44" x2="0" y2="-50" stroke="#cbd5e1" strokeWidth="2" transform={`rotate(${a})`} />
            ))}
            <line x1="0" y1="0" x2="0" y2="-36" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" transform={`rotate(${deg2})`} />
            <line x1="0" y1="0" x2="26" y2="0" stroke="#1e293b" strokeWidth="4.2" strokeLinecap="round" />
            <circle r="4" fill="#dc2626" />
            <text x="0" y="78" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={hit ? "#b45309" : "#475569"}>
              墙钟 3:{String(offset).padStart(2, "0")} {offset > 0 ? `(快${offset}分)` : ""}
            </text>
          </g>
        </svg>
      </div>
      <div className="toy-controls">
        <span className="toy-hint">⏱️ 拨快右侧墙钟分针，对比两只钟走时快慢</span>
        <input type="range" min={0} max={25} value={offset} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
    </div>
  );
}
