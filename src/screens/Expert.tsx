import { AnswerTag, Avatar, Back, Halo, Sparkline } from "../components/ui";
import { hash } from "../game/random";

export const EXPERT_PRICE = 49;

export function Expert({ handle, subscribed, onBack, onSubscribe, onPro }: { handle: string; subscribed: boolean; onBack: () => void; onSubscribe: () => void; onPro: () => void }) {
  const h = hash(handle);
  const acc = 66 + (h % 12);
  const subs = 300 + (h % 1800);
  const preds = 120 + (h % 300);
  return (
    <div className="screen">
      <Halo style={{ left: -40, top: -80, width: 470, height: 380 }} />
      <div className="row" style={{ marginTop: 10 }}>
        <Back onClick={onBack} />
        <div className="spacer" />
        <b style={{ fontSize: 17 }}>Uzman</b>
        <div className="spacer" />
        <div style={{ width: 36 }} />
      </div>
      <div style={{ display: "grid", justifyItems: "center", marginTop: 16 }}>
        <Avatar handle={handle} size={80} />
        <h1 style={{ fontSize: 22, margin: "12px 0 8px" }}>{handle}</h1>
        <span className="pill gold">Üst %{1 + (h % 4)} · Piyasa uzmanı</span>
      </div>
      <div className="stat-grid" style={{ marginTop: 16 }}>
        <div className="panel stat"><b className="lime">%{acc}</b><span className="small muted">İsabet</span></div>
        <div className="panel stat"><b>{subs.toLocaleString("tr-TR")}</b><span className="small muted">Abone</span></div>
        <div className="panel stat"><b>{preds}</b><span className="small muted">Tahmin</span></div>
      </div>
      <div className="eyebrow" style={{ marginTop: 20 }}>30 günlük isabet</div>
      <Sparkline seed={h % 9999} height={70} />
      <div className="eyebrow" style={{ marginTop: 12 }}>Son tahminler</div>
      <div className="list" style={{ marginTop: 8 }}>
        <div className="list-item">
          <span style={{ flex: 1, fontSize: 14 }}>BIST100 haftayı yükselişle kapatır</span>
          <AnswerTag a="EVET" />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="list-item">
            <div className={subscribed ? "" : "blur-lock"} style={{ flex: 1, fontSize: 14 }}>
              {subscribed ? (i ? "Dolar/TL bugün %0,3'ten fazla yükselir" : "Bankacılık endeksi BIST100'ü geçer") : "Kilitli tahmin içeriği burada"}
            </div>
            {subscribed ? <AnswerTag a={i ? "HAYIR" : "EVET"} /> : <span aria-label="Kilitli">🔒</span>}
          </div>
        ))}
      </div>
      <div className="spacer" style={{ minHeight: 20 }} />
      <button className="cta" onClick={onSubscribe} disabled={subscribed}>
        {subscribed ? "Bekleme listesindesin ✓" : `Abone ol · ${EXPERT_PRICE}₺/ay`}
      </button>
      <button className="link center" style={{ marginTop: 12 }} onClick={onPro}>Tüm üst %5'i görmek için Signal Pro →</button>
      <p className="center muted small" style={{ marginTop: 10 }}>Gelirin %80'i uzmana, %20'si platforma. Yatırım tavsiyesi değildir.</p>
    </div>
  );
}
