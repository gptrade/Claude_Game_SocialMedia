import { useEffect, useState } from "react";
import { Halo } from "../components/ui";
import { cardById } from "../game/cards";
import { accuracy, badgeById, streak, topPercent } from "../game/engine";
import type { DayRecord, GameState } from "../game/types";
import { haptic } from "../lib/telegram";

export function Reveal({ day, state, leagueRank, onContinue }: { day: DayRecord; state: GameState; leagueRank: number; onContinue: () => void }) {
  const res = day.resolved ?? [];
  const correct = res.filter((r) => r.correct).length;
  const acc = accuracy(res);
  const gained = res.reduce((s, r) => s + r.points, 0);
  const [shown, setShown] = useState(0);

  // Sonuçları tek tek aç: gerilim + dopamin
  useEffect(() => {
    if (shown >= res.length) {
      haptic.success();
      return;
    }
    const t = setTimeout(() => {
      haptic.tap();
      setShown((n) => n + 1);
    }, shown === 0 ? 500 : 420);
    return () => clearTimeout(t);
  }, [shown, res.length]);

  const done = shown >= res.length;
  const s = streak(state);
  const badge = day.newBadges?.map(badgeById).find(Boolean);

  return (
    <div className="screen">
      <Halo style={{ left: 40, top: -120, width: 310, height: 380 }} />
      <div className="eyebrow center lime" style={{ marginTop: 28 }}>Sonuçlar açıldı</div>
      <div className="display center" style={{ fontSize: 76, lineHeight: 1.15, textShadow: "0 0 30px #b6ff3b66" }}>
        {done ? correct : res.slice(0, shown).filter((r) => r.correct).length}/{res.length}
      </div>
      <div className="center" style={{ fontWeight: 500, opacity: done ? 1 : 0.3, transition: "opacity .4s" }}>
        İsabet %{acc} · <span className={gained >= 0 ? "lime" : "red"}>{gained >= 0 ? "+" : ""}{gained} itibar puanı</span>
      </div>
      <div className="row" style={{ justifyContent: "center", gap: 8, marginTop: 16, flexWrap: "wrap", opacity: done ? 1 : 0, transition: "opacity .4s" }}>
        {s > 0 && <span className="pill gold">{s} gün isabet serisi</span>}
        <span className="pill lime">Haftalık lig: {leagueRank}.</span>
        <span className="pill">Üst %{topPercent(acc)}</span>
      </div>

      <div className="list" style={{ marginTop: 18 }}>
        {res.map((r, i) => {
          const c = cardById(r.cardId, state.userCards);
          const visible = i < shown;
          return (
            <div key={r.cardId} className="list-item" style={{ opacity: visible ? 1 : 0.15, transform: visible ? "none" : "scale(.98)", transition: "all .35s ease", borderColor: visible ? (r.correct ? "#22e58b44" : "#ff4d6d44") : undefined }}>
              <div style={{ width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800, background: visible ? (r.correct ? "var(--green)" : "var(--red)") : "#ffffff22", color: "#071006" }}>
                {visible ? (r.correct ? "✓" : "✕") : "?"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{c?.question}</div>
                <div className="small muted">Senin: {r.answer} · %{c?.communityYes} EVET · Sonuç: {visible ? r.outcome : "…"}</div>
              </div>
              <b className={r.correct ? "green" : "red"} style={{ opacity: visible ? 1 : 0 }}>{r.points > 0 ? "+" : ""}{r.points}</b>
            </div>
          );
        })}
      </div>

      {badge && done && (
        <div className="panel row" style={{ marginTop: 18, padding: "13px 15px", borderColor: "#ffd84d55", animation: "fadein .4s ease" }}>
          <div className="hex" style={{ width: 36, height: 40, background: "#ffd84d" }}><span style={{ color: "#3a2c00" }}>★</span></div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>Yeni rozet: {badge.name}</div>
            <div className="small muted">{badge.desc}</div>
          </div>
        </div>
      )}
      <div className="spacer" style={{ minHeight: 20 }} />
      <button className="cta" onClick={onContinue} disabled={!done}>Ligdeki yerini gör</button>
    </div>
  );
}
