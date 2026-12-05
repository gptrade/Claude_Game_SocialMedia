import type { CSSProperties, ReactNode } from "react";
import { haptic } from "../lib/telegram";

export type Tab = "today" | "league" | "create" | "profile";

export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const go = (t: Tab) => () => {
    haptic.tap();
    onTab(t);
  };
  return (
    <nav className="tabbar" aria-label="Sekmeler">
      <button className={`tab ${tab === "today" ? "on" : ""}`} onClick={go("today")}>Bugün</button>
      <button className={`tab ${tab === "league" ? "on" : ""}`} onClick={go("league")}>Lig</button>
      <button className="tab-plus" onClick={go("create")} aria-label="Kart oluştur">+</button>
      <button className={`tab ${tab === "profile" ? "on" : ""}`} onClick={go("profile")}>Profil</button>
    </nav>
  );
}

export function Halo({ style }: { style: CSSProperties }) {
  return <div className="halo" style={style} />;
}

export function Ring({ value, size = 120, stroke = 12, color = "var(--lime)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#ffffff14" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, Math.max(0, value)) / 100)}
          style={{ transition: "stroke-dashoffset 0.9s ease", filter: `drop-shadow(0 0 8px ${color})` }}
        />
      </svg>
      <div className="label">{children}</div>
    </div>
  );
}

export function AnswerTag({ a }: { a: "EVET" | "HAYIR" }) {
  return <span className={`tag ${a === "EVET" ? "yes" : "no"}`}>{a}</span>;
}

export function Back({ onClick }: { onClick: () => void }) {
  return (
    <button className="icon-btn" onClick={onClick} aria-label="Geri">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

export function Avatar({ handle, size = 26, color }: { handle: string; size?: number; color?: string }) {
  const hue = [...handle].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 360;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
        fontSize: size * 0.42,
        fontWeight: 700,
        background: color ?? `hsl(${hue} 45% 28%)`,
        border: `1px solid hsl(${hue} 60% 55% / .5)`,
      }}
    >
      {handle.replace("@", "").charAt(0).toUpperCase()}
    </div>
  );
}

export function Sparkline({ seed, color = "var(--lime)", height = 110 }: { seed: number; color?: string; height?: number }) {
  const pts: number[] = [];
  let v = 50;
  let s = seed;
  for (let i = 0; i < 18; i++) {
    s = (s * 9301 + 49297) % 233280;
    v = Math.max(10, Math.min(90, v + ((s / 233280) - 0.42) * 22));
    pts.push(v);
  }
  const w = 290;
  const step = w / (pts.length - 1);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)},${(100 - p).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} 100`} preserveAspectRatio="none" style={{ width: "100%", height }}>
      <defs>
        <linearGradient id={`g${seed}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},100 L0,100 Z`} fill={`url(#g${seed})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Toast({ text }: { text: string | null }) {
  return text ? <div className="toast" role="status">{text}</div> : null;
}
