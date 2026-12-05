import { Avatar, Halo } from "../components/ui";
import { formatDuration, leagueTable, PROMOTE_TOP, RELEGATE_FROM, TIERS } from "../game/league";
import type { GameState } from "../game/types";

export function League({ state, now, onExpert }: { state: GameState; now: Date; onExpert: (handle: string) => void }) {
  const { tier, rows, endsInMs } = leagueTable(state, now);
  const me = rows.find((r) => r.isYou)!;
  const podium = [rows[1], rows[0], rows[2]];
  const nextTier = TIERS[TIERS.findIndex((t) => t.name === tier.name) + 1];
  // Kendi çevrendeki 6 satır (kürsü hariç)
  const startIdx = Math.max(3, Math.min(rows.length - 6, me.rank - 3));
  const around = rows.slice(startIdx, startIdx + 6);

  return (
    <div className="screen with-tabs">
      <Halo style={{ left: -40, top: -80, width: 470, height: 360 }} />
      <div className="eyebrow" style={{ marginTop: 20 }}>Haftalık lig</div>
      <div className="row">
        <div className="display" style={{ fontSize: 26, color: "#7CF5FF", textShadow: "0 0 20px #4fe3f066" }}>{tier.name}</div>
        <div className="spacer" />
        <span className="small muted">Bitişe {formatDuration(endsInMs)}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", alignItems: "end", gap: 10, marginTop: 22 }}>
        {podium.map((r, i) => {
          const h = i === 1 ? 72 : 44;
          const col = i === 1 ? "var(--gold)" : i === 0 ? "#cfd6e0" : "var(--orange)";
          return (
            <button key={r.handle} style={{ display: "grid", justifyItems: "center", gap: 4 }} onClick={() => !r.isYou && onExpert(r.handle)}>
              <div style={{ position: "relative" }}>
                <Avatar handle={r.handle} size={i === 1 ? 64 : 56} />
                <span style={{ position: "absolute", bottom: -8, left: "50%", transform: "translateX(-50%)", width: 22, height: 22, borderRadius: "50%", background: col, color: "#111", fontWeight: 800, fontSize: 12, display: "grid", placeItems: "center" }}>{r.rank}</span>
              </div>
              <span className="small" style={{ marginTop: 8 }}>{r.handle}</span>
              <b style={{ color: col, fontSize: 14 }}>{r.points.toLocaleString("tr-TR")}</b>
              <div style={{ width: "100%", height: h, borderRadius: "12px 12px 0 0", background: `linear-gradient(${col}33, transparent)`, borderTop: `2px solid ${col}` }} />
            </button>
          );
        })}
      </div>

      <div className="pill lime" style={{ alignSelf: "flex-start", marginTop: 14 }}>
        ↑ Yükselme bölgesi · ilk {PROMOTE_TOP}{nextTier ? ` ${nextTier.name}'e` : ""}
      </div>

      <div className="list" style={{ marginTop: 8 }}>
        {around.map((r) => (
          <button key={r.handle} className={`list-item ${r.isYou ? "you" : ""}`} onClick={() => !r.isYou && onExpert(r.handle)} style={{ textAlign: "left" }}>
            <b style={{ width: 22, color: r.rank <= PROMOTE_TOP ? "var(--lime)" : r.rank >= RELEGATE_FROM ? "var(--red)" : undefined }}>{r.rank}</b>
            <Avatar handle={r.isYou ? state.handle : r.handle} />
            <span style={{ flex: 1, fontWeight: r.isYou ? 700 : 500 }}>{r.isYou ? `Sen · @${state.handle}` : r.handle}</span>
            <span className="small muted">%{r.accuracy}</span>
            <b style={{ width: 52, textAlign: "right" }}>{r.points.toLocaleString("tr-TR")}</b>
          </button>
        ))}
      </div>
      <div className="pill" style={{ alignSelf: "flex-start", marginTop: 10, color: "var(--red)", borderColor: "#ff4d6d55" }}>
        ↓ Düşme bölgesi {RELEGATE_FROM}-{rows.length}. sıra
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>
        Puanın, bu hafta açılan sonuçlardan gelir. Doğru +60, yanlış −20.
      </p>
    </div>
  );
}
