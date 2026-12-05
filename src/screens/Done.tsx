import { AnswerTag, Halo, Ring } from "../components/ui";
import { formatCountdown, revealAt, REVEAL_HOUR, REVEAL_MINUTE } from "../game/engine";
import type { Card, Prediction } from "../game/types";

export function Done({ roundKey, now, cards, predictions, onInvite, onLeague, onDemoReveal, isToday, resolved }: {
  roundKey: string;
  now: Date;
  cards: Card[];
  predictions: Prediction[];
  onInvite: () => void;
  onLeague: () => void;
  onDemoReveal?: () => void;
  isToday: boolean;
  /** Tur çözüldü (demo ile erken açıldıysa): sayaç yeni kartlara kalan süreyi gösterir */
  resolved?: boolean;
}) {
  const left = revealAt(roundKey).getTime() - now.getTime();
  const pct = 100 - Math.min(100, (left / (24 * 3600 * 1000)) * 100);
  const time = `${String(REVEAL_HOUR).padStart(2, "0")}:${String(REVEAL_MINUTE).padStart(2, "0")}`;
  const when = resolved ? `Yeni kartlar ${isToday ? "bugün" : "yarın"} ${time}` : `${isToday ? "Bugün" : "Yarın"} ${time} · reveal`;
  return (
    <div className="screen with-tabs">
      <Halo style={{ left: 20, top: -60, width: 350, height: 380 }} />
      <div style={{ display: "grid", justifyItems: "center", marginTop: 40 }}>
        <Ring value={100} size={120}>
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="var(--lime)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Ring>
        <h1 style={{ fontSize: 22, margin: "18px 0 14px" }}>{predictions.length}/{cards.length} sinyal gönderildi</h1>
        <div className="eyebrow">{resolved ? "Yeni kartlara kalan" : "Sonuçlara kalan"}</div>
        <div className="display lime" style={{ fontSize: 44, textShadow: "0 0 24px #b6ff3b77", margin: "4px 0" }}>{formatCountdown(left)}</div>
        <div className="small muted">{when}</div>
        <div className="bar" style={{ width: 160, marginTop: 10, height: 4 }}><div style={{ width: `${pct}%`, background: "var(--lime)" }} /></div>
      </div>

      <div className="list" style={{ marginTop: 26 }}>
        {predictions.map((p) => {
          const c = cards.find((x) => x.id === p.cardId);
          return (
            <div key={p.cardId} className="list-item" style={{ padding: "11px 14px" }}>
              <span style={{ flex: 1, fontSize: 14 }}>{c?.question}</span>
              <AnswerTag a={p.answer} />
            </div>
          );
        })}
      </div>

      <button className="panel row" style={{ marginTop: 22, padding: "14px 16px", textAlign: "left", borderColor: "#ffd84d44" }} onClick={onInvite}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: "#ffd84d22", display: "grid", placeItems: "center" }} className="gold">⚔</div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>Arkadaşını meydan okumaya çağır</div>
          <div className="small muted">Aynı kartlarda kapışın · +100 itibar</div>
        </div>
      </button>

      <div style={{ marginTop: 22 }}>
        <button className="cta ghost" onClick={onLeague}>Haftalık ligi gör</button>
      </div>
      {onDemoReveal && (
        <button className="link center" style={{ marginTop: 14 }} onClick={onDemoReveal}>
          Demo: sonuçları şimdi aç
        </button>
      )}
    </div>
  );
}
