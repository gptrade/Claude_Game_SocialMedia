import { useRef, useState } from "react";
import { Halo, Ring, Sparkline } from "../components/ui";
import { categoryMeta } from "../game/cards";
import { hash } from "../game/random";
import type { Answer, Card } from "../game/types";
import { haptic } from "../lib/telegram";

const THRESHOLD = 90;

export function Today({ cards, answered, onAnswer, isFirstEver }: { cards: Card[]; answered: number; onAnswer: (card: Card, a: Answer) => void; isFirstEver: boolean }) {
  const card = cards[answered];
  const [dx, setDx] = useState(0);
  const [drag, setDrag] = useState(false);
  const [leaving, setLeaving] = useState<Answer | null>(null);
  const start = useRef<number | null>(null);

  if (!card) return null;
  const meta = categoryMeta(card.category);

  const commit = (a: Answer) => {
    if (leaving) return;
    haptic.swipe();
    setLeaving(a);
    setTimeout(() => {
      onAnswer(card, a);
      setLeaving(null);
      setDx(0);
    }, 280);
  };

  const onDown = (e: React.PointerEvent) => {
    start.current = e.clientX;
    setDrag(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (start.current != null) setDx(e.clientX - start.current);
  };
  const onUp = () => {
    setDrag(false);
    start.current = null;
    if (dx > THRESHOLD) commit("EVET");
    else if (dx < -THRESHOLD) commit("HAYIR");
    else setDx(0);
  };

  const x = leaving === "EVET" ? 520 : leaving === "HAYIR" ? -520 : dx;
  const seed = hash(card.id) % 10000;

  return (
    <div className="screen with-tabs">
      <Halo style={{ left: -100, top: 150, width: 590, height: 590, opacity: 0.18 }} />
      <div className="row" style={{ marginTop: 6 }}>
        <div className="progress" aria-label={`${answered + 1}/${cards.length}`}>
          {cards.map((c, i) => (
            <span key={c.id} className={i < answered ? "done" : i === answered ? "current" : ""} />
          ))}
        </div>
        <div className="spacer" />
        <span className="small" style={{ color: "#cfd6cb" }}>Bugünün sinyalleri · {answered + 1}/{cards.length}</span>
      </div>

      <div className="deck">
        {answered < cards.length - 2 && <div className="card-back" style={{ left: 22, right: 22, top: 28, height: 420, opacity: 0.6 }} />}
        {answered < cards.length - 1 && <div className="card-back" style={{ left: 8, right: 8, top: 14, height: 430 }} />}
        <div
          key={card.id}
          className={`pcard ${drag ? "dragging" : ""}`}
          style={{ transform: `translateX(${x}px) rotate(${x / 18}deg)`, opacity: leaving ? 0 : 1 }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <div className="row">
            <span className="pill" style={{ color: meta.color, borderColor: `${meta.color}66`, background: `${meta.color}14`, letterSpacing: ".08em", fontWeight: 700, fontSize: 11 }}>
              {meta.label.toLocaleUpperCase("tr-TR")}
            </span>
            <div className="spacer" />
            <span className="small" style={{ color: "#cfd6cb" }}>{card.closesLabel}</span>
          </div>
          <h2>{card.question}</h2>
          <div style={{ marginTop: 18 }}>
            <Sparkline seed={seed} color={meta.color} />
          </div>
          <div className="small muted" style={{ marginTop: 6 }}>Kaynak: {card.source}</div>
          <div className="spacer" />
          <div className="small muted">{card.predictors.toLocaleString("tr-TR")} kişi tahmin etti</div>
          <div className="stamp yes" style={{ opacity: Math.max(0, dx / THRESHOLD) }}>EVET</div>
          <div className="stamp no" style={{ opacity: Math.max(0, -dx / THRESHOLD) }}>HAYIR</div>
        </div>
      </div>

      <div className="center" style={{ display: "grid", justifyItems: "center", gap: 6, margin: "4px 0 16px" }}>
        <Ring value={card.communityYes} size={104} stroke={11}>
          <span className="display" style={{ fontSize: 24 }}>%{card.communityYes}</span>
        </Ring>
        <span className="small lime" style={{ fontWeight: 600 }}>Topluluk {card.communityYes >= 50 ? "EVET" : "HAYIR"} diyor</span>
      </div>

      <div className="swipe-buttons">
        <button className="swipe-btn no" onClick={() => commit("HAYIR")}>← HAYIR</button>
        <button className="swipe-btn yes" onClick={() => commit("EVET")}>EVET →</button>
      </div>
      {isFirstEver && <p className="center muted small" style={{ marginTop: 12 }}>Giriş yok · ilk tahminden sonra misafir profil</p>}
    </div>
  );
}
