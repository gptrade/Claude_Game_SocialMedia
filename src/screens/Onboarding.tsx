import { useState } from "react";
import { Halo } from "../components/ui";
import { CATEGORIES } from "../game/cards";
import type { Category } from "../game/types";
import { haptic } from "../lib/telegram";

export function Onboarding({ onDone }: { onDone: (interests: Category[]) => void }) {
  const [sel, setSel] = useState<Category[]>(["piyasa", "futbol", "trend"]);
  const toggle = (c: Category) => {
    haptic.tap();
    setSel((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  };
  return (
    <div className="screen">
      <Halo style={{ left: -120, top: -120, width: 630, height: 520 }} />
      <div className="center" style={{ marginTop: 56 }}>
        <Logo />
        <div className="display lime" style={{ fontSize: 32, marginTop: 10, textShadow: "0 0 24px #b6ff3b88" }}>SIGNAL</div>
      </div>
      <h1 className="center" style={{ fontSize: 26, lineHeight: 1.2, margin: "34px 6px 10px" }}>Neyi tahmin etmeyi seversin?</h1>
      <p className="center muted" style={{ margin: 0 }}>Her sabah ilgi alanlarına göre 5 kart. En az 3 seç.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 36 }}>
        {CATEGORIES.map((c) => {
          const on = sel.includes(c.id);
          return (
            <button key={c.id} className={`chip ${on ? "on" : ""}`} onClick={() => toggle(c.id)} aria-pressed={on}>
              {on && <span className="dot">✓</span>}
              {c.label}
            </button>
          );
        })}
      </div>
      <div className="spacer" style={{ minHeight: 24 }} />
      <p className="center muted small">{sel.length} seçildi</p>
      <button className="cta" disabled={sel.length < 3} onClick={() => onDone(sel)}>
        Başla · ilk sinyalini gönder
      </button>
      <p className="center muted small" style={{ marginTop: 14 }}>Kayıt yok · e-posta yok · 5 saniye</p>
    </div>
  );
}

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ filter: "drop-shadow(0 0 14px #b6ff3b88)" }}>
      <rect x="2" y="2" width="60" height="60" rx="18" fill="#0e140e" stroke="#b6ff3b" strokeWidth="2" />
      <path d="M12 38 L22 38 L28 22 L36 46 L42 30 L52 30" fill="none" stroke="#b6ff3b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
