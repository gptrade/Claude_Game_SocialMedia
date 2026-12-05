import { useState } from "react";
import { Avatar, Halo } from "../components/ui";

export const PRO_PRICE = 199;

export function Paywall({ joined, onClose, onJoin }: { joined: boolean; onClose: () => void; onJoin: () => void }) {
  const [plan, setPlan] = useState<"pro" | "expert">("pro");
  return (
    <div className="screen">
      <Halo style={{ left: -60, top: -80, width: 510, height: 420, opacity: 0.35 }} />
      <button className="icon-btn sheet-close" onClick={onClose} aria-label="Kapat">✕</button>
      <div className="display center lime" style={{ fontSize: 34, marginTop: 40, textShadow: "0 0 26px #b6ff3b88" }}>SIGNAL PRO</div>
      <p className="center" style={{ margin: "6px 0 0" }}>En isabetli %5'in ne düşündüğünü gör.</p>

      <div className="panel" style={{ position: "relative", marginTop: 20, padding: 16, overflow: "hidden" }}>
        <div className="blur-lock" style={{ display: "grid", gap: 18 }}>
          {["@kaan.analiz", "@ayse.trend", "@mert.fx"].map((h) => (
            <div key={h} className="row">
              <Avatar handle={h} size={36} />
              <div style={{ flex: 1 }}>
                <div style={{ height: 10, width: 150, borderRadius: 5, background: "#ffffff40" }} />
                <div style={{ height: 8, width: 210, borderRadius: 4, background: "#ffffff22", marginTop: 8 }} />
              </div>
              <span className="tag yes">EVET</span>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <span className="pill lime">🔒 Üst %5 tahminciler · Pro</span>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16, padding: "14px 17px" }}>
        <div className="eyebrow small lime">AI özeti · bugün</div>
        <p style={{ margin: "6px 0 0", fontSize: 14 }}>Üst tahmincilerin çoğunluğu BIST100 için EVET diyor; bankacılık hacmi belirleyici.</p>
        <p className="small muted" style={{ margin: "6px 0 0" }}>Örnek içerik</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 18 }}>
        <button className="panel" style={{ padding: 16, textAlign: "left", borderColor: plan === "pro" ? "var(--lime)" : undefined, boxShadow: plan === "pro" ? "0 0 20px #b6ff3b33" : undefined }} onClick={() => setPlan("pro")}>
          <div style={{ fontWeight: 600 }}>Signal Pro</div>
          <div className="display lime" style={{ fontSize: 20, margin: "4px 0" }}>{PRO_PRICE}₺/ay</div>
          <div className="small muted">AI özet + üst %5 akışı</div>
        </button>
        <button className="panel" style={{ padding: 16, textAlign: "left", borderColor: plan === "expert" ? "var(--lime)" : undefined }} onClick={() => setPlan("expert")}>
          <div style={{ fontWeight: 600 }}>Uzman aboneliği</div>
          <div className="display" style={{ fontSize: 20, margin: "4px 0" }}>49₺/ay</div>
          <div className="small muted">@kaan.analiz'i takip et</div>
        </button>
      </div>

      <div className="spacer" style={{ minHeight: 20 }} />
      <button className="cta" onClick={onJoin} disabled={joined}>
        {joined ? "Bekleme listesindesin ✓" : "Erken erişim listesine katıl"}
      </button>
      <p className="center muted small" style={{ marginTop: 12, lineHeight: 1.5 }}>
        Ödemeler yakında açılıyor; şimdilik ücret alınmaz. Yatırım tavsiyesi değildir. Gerçek para yok, yalnızca puan. Uzman aboneliklerinden platform %20 komisyon alır.
      </p>
    </div>
  );
}
