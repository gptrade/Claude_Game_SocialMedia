import { Halo, Ring } from "../components/ui";
import { categoryMeta } from "../game/cards";
import { accuracy, allResolved, BADGES, categoryAccuracy, streak, title } from "../game/engine";
import { tierFor } from "../game/league";
import type { GameState } from "../game/types";

const BADGE_COLORS = ["var(--gold)", "var(--lime)", "var(--cyan)", "var(--violet)", "var(--orange)"];

export function Profile({ state, onCreate, onPro }: { state: GameState; onCreate: () => void; onPro: () => void }) {
  const all = allResolved(state);
  const acc = accuracy(all);
  const cats = categoryAccuracy(state);
  return (
    <div className="screen with-tabs">
      <Halo style={{ left: 40, top: -80, width: 310, height: 340 }} />
      <div style={{ display: "grid", justifyItems: "center", marginTop: 26 }}>
        <Ring value={all.length ? acc : 8} size={112} stroke={8}>
          <div style={{ width: 84, height: 84, borderRadius: "50%", background: "#1d2a22", display: "grid", placeItems: "center", fontSize: 34, fontWeight: 700 }}>
            {state.handle.charAt(0).toUpperCase()}
          </div>
        </Ring>
        <h1 style={{ fontSize: 22, margin: "12px 0 8px" }}>@{state.handle}</h1>
        <span className="pill gold">{title(state)} · {tierFor(state.reputation).name}</span>
      </div>

      <div className="stat-grid" style={{ marginTop: 18 }}>
        <div className="panel stat"><b className="lime">{state.reputation.toLocaleString("tr-TR")}</b><span className="small muted">İtibar</span></div>
        <div className="panel stat"><b style={{ color: "var(--cyan)" }}>%{acc}</b><span className="small muted">İsabet</span></div>
        <div className="panel stat"><b style={{ color: "var(--orange)" }}>{streak(state)}</b><span className="small muted">Gün seri</span></div>
      </div>

      <div className="eyebrow" style={{ marginTop: 22 }}>Kategori isabeti</div>
      <div style={{ display: "grid", gap: 12, marginTop: 10 }}>
        {cats.length === 0 && <p className="small muted" style={{ margin: 0 }}>İlk sonuçların açılınca burada kategorilere göre isabetin görünecek.</p>}
        {cats.slice(0, 4).map((c) => {
          const m = categoryMeta(c.category);
          return (
            <div key={c.category}>
              <div className="row" style={{ marginBottom: 6, fontSize: 15 }}>
                <span>{m.label}</span>
                <div className="spacer" />
                <b style={{ color: m.color }}>%{c.accuracy}</b>
              </div>
              <div className="bar"><div style={{ width: `${c.accuracy}%`, background: m.color, boxShadow: `0 0 10px ${m.color}` }} /></div>
            </div>
          );
        })}
      </div>

      <div className="eyebrow" style={{ marginTop: 24 }}>Rozetler</div>
      <div className="row" style={{ marginTop: 10, justifyContent: "space-between" }}>
        {BADGES.map((b, i) => {
          const on = state.badges.includes(b.id);
          return (
            <div key={b.id} title={`${b.name} · ${b.desc}`} className="hex" style={{ background: on ? BADGE_COLORS[i] : "#ffffff14" }}>
              <div className="hex" style={{ width: 50, height: 56, background: on ? "#141a12" : "#0c0f0c", color: on ? BADGE_COLORS[i] : "#ffffff30", fontSize: 22 }}>★</div>
            </div>
          );
        })}
      </div>

      {state.userCards.length > 0 && (
        <>
          <div className="eyebrow" style={{ marginTop: 24 }}>Kartlarım</div>
          <div className="list" style={{ marginTop: 10 }}>
            {state.userCards.map((c) => (
              <div key={c.id} className="list-item">
                <span style={{ flex: 1, fontSize: 14 }}>{c.question}</span>
                <span className="pill small" style={{ color: "var(--gold)" }}>{c.status}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <button className="cta ghost" style={{ marginTop: 24 }} onClick={onCreate}>+ Kendi tahmin kartını oluştur</button>
      <button className="link center" style={{ marginTop: 16 }} onClick={onPro}>Signal Pro'yu keşfet →</button>
    </div>
  );
}
