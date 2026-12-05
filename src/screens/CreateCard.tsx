import { useEffect, useState } from "react";
import { Back } from "../components/ui";
import { CATEGORIES } from "../game/cards";
import { clarityCheck, localClarityCheck, type ClarityVerdict } from "../game/clarity";
import { hash } from "../game/random";
import type { Category, UserCard } from "../game/types";
import { haptic } from "../lib/telegram";

const CREATE_CATS: Category[] = ["piyasa", "kripto", "futbol", "trend", "doviz", "teknoloji"];

export function CreateCard({ handle, onBack, onPublish }: { handle: string; onBack: () => void; onPublish: (c: UserCard) => void }) {
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState<Category>("piyasa");
  const [closes, setCloses] = useState("");
  const [source, setSource] = useState("");
  const [verdict, setVerdict] = useState<ClarityVerdict | null>(null);
  const [checking, setChecking] = useState(false);

  // Yazarken anlık yerel kontrol
  const live = localClarityCheck({ question, closes, source });
  useEffect(() => setVerdict(null), [question, closes, source]);

  const publish = async () => {
    setChecking(true);
    const v = await clarityCheck({ question, closes, source });
    setChecking(false);
    setVerdict(v);
    if (!v.ok) {
      haptic.error();
      return;
    }
    haptic.success();
    onPublish({
      id: `user-${hash(question + Date.now()).toString(36)}`,
      category,
      question: question.trim(),
      closesLabel: closes.trim(),
      closesAt: closes.trim(),
      source: source.trim(),
      communityYes: 50,
      predictors: 0,
      author: handle,
      createdAt: Date.now(),
      status: "incelemede",
    });
  };

  const shown = verdict ?? (question.length > 8 ? live : null);

  return (
    <div className="screen">
      <div className="row" style={{ marginTop: 10 }}>
        <Back onClick={onBack} />
        <div className="spacer" />
        <b style={{ fontSize: 17 }}>Yeni tahmin kartı</b>
        <div className="spacer" />
        <div style={{ width: 36 }} />
      </div>

      <div style={{ display: "grid", gap: 16, marginTop: 24 }}>
        <div className="field">
          <label className="eyebrow" htmlFor="q">Soru</label>
          <textarea id="q" className="input" rows={2} maxLength={120} placeholder="THY hissesi cuma günü 300₺ üstünde kapatır mı?" value={question} onChange={(e) => setQuestion(e.target.value)} />
        </div>
        <div className="field">
          <span className="eyebrow" style={{ display: "block", marginBottom: 8 }}>Kategori</span>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {CREATE_CATS.map((c) => (
              <button key={c} className={`chip ${category === c ? "on" : ""}`} style={{ padding: "8px 14px", fontSize: 14 }} onClick={() => setCategory(c)}>
                {CATEGORIES.find((x) => x.id === c)!.short}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label className="eyebrow" htmlFor="c">Kapanış</label>
          <input id="c" className="input" placeholder="Cuma · 18:00" value={closes} onChange={(e) => setCloses(e.target.value)} />
        </div>
        <div className="field">
          <label className="eyebrow" htmlFor="s">Doğrulama kaynağı</label>
          <input id="s" className="input" placeholder="Borsa İstanbul resmî kapanış fiyatı" value={source} onChange={(e) => setSource(e.target.value)} />
        </div>
      </div>

      {shown && (
        <div className="panel" style={{ marginTop: 18, padding: "13px 15px", borderColor: shown.ok ? "#22e58b55" : "#ffd84d55" }}>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <span style={{ color: shown.ok ? "var(--green)" : "var(--gold)", fontSize: 18 }}>{shown.ok ? "✓" : "!"}</span>
            <div style={{ fontSize: 14 }}>
              <b>{shown.via === "ai" ? "AI kontrolü" : "Netlik kontrolü"}:</b> {shown.summary}
              {shown.issues.length > 0 && (
                <ul style={{ margin: "6px 0 0", paddingLeft: 18, color: "#cfd6cb" }}>
                  {shown.issues.map((i) => <li key={i}>{i}</li>)}
                </ul>
              )}
              {shown.suggestion && <div style={{ marginTop: 6 }} className="lime">Öneri: {shown.suggestion}</div>}
            </div>
          </div>
        </div>
      )}

      {question.trim() && (
        <div className="panel" style={{ marginTop: 14, padding: "14px 16px" }}>
          <div className="eyebrow small">Önizleme · @{handle} tarafından</div>
          <div style={{ fontWeight: 600, fontSize: 16, marginTop: 6 }}>{question}</div>
        </div>
      )}

      <div className="spacer" style={{ minHeight: 20 }} />
      <button className="cta" disabled={!question.trim() || checking} onClick={publish}>
        {checking ? "AI kontrol ediyor…" : "Yayınla"}
      </button>
      <p className="center muted small" style={{ marginTop: 10 }}>Kartlar yayından önce netlik kontrolünden geçer.</p>
    </div>
  );
}
