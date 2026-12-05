export interface ClarityInput {
  question: string;
  closes: string;
  source: string;
}

export interface ClarityVerdict {
  ok: boolean;
  /** Kullanıcıya gösterilecek tek cümlelik özet */
  summary: string;
  issues: string[];
  /** Önerilen daha net soru (varsa) */
  suggestion?: string;
  via: "ai" | "yerel";
}

const VAGUE = ["iyi", "kötü", "çok", "biraz", "baya", "olabilir", "sanırım", "galiba", "muhtemelen", "güzel", "harika", "berbat", "efsane", "patlar", "çakılır", "uçar"];
const MEASURABLE = /(\d|%|yüzde|yeşil|kırmızı|kazanır|kaybeder|berabere|yükselir|düşer|üstünde|altında|geçer|değişir|olur mu|açıklar|duyurur|girer|çıkar|gol|sıra|1 numara)/i;
const MONEY_OR_HARM = /(bahis|iddaa|para yatır|kaç para|ölür|ölecek|intihar|saldırı|bomba)/i;

/**
 * Yerel (anında) netlik kontrolü. AI kontrolü erişilemezse bu kullanılır,
 * AI varsa önce bu çalışır ve bariz sorunları sunucuya gitmeden yakalar.
 */
export function localClarityCheck({ question, closes, source }: ClarityInput): ClarityVerdict {
  const q = question.trim();
  const issues: string[] = [];
  if (q.length < 12) issues.push("Soru çok kısa; ne tahmin edildiği net değil.");
  if (q.length > 120) issues.push("Soru 120 karakteri geçmesin.");
  if (!/\bmı\?|\bmi\?|\bmu\?|\bmü\?/i.test(q)) issues.push("Soru EVET/HAYIR ile cevaplanabilir olmalı (… mı? / mi? ile bitsin).");
  const words = q.toLowerCase().split(/\s+/);
  const vague = VAGUE.filter((v) => words.includes(v));
  if (vague.length) issues.push(`Belirsiz ifade: “${vague.join("”, “")}”. Ölçülebilir bir eşik yaz.`);
  if (!MEASURABLE.test(q)) issues.push("Ölçülebilir bir koşul ekle (sayı, yüzde, sonuç ya da sıralama).");
  if (!closes.trim()) issues.push("Kapanış zamanı gerekli.");
  if (source.trim().length < 6) issues.push("Sonucu doğrulayacak tek bir kaynak yaz.");
  if (MONEY_OR_HARM.test(q)) issues.push("Bahis, para ya da zarar içeren sorular yayınlanamaz.");
  const ok = issues.length === 0;
  return {
    ok,
    summary: ok
      ? "Soru net, ölçülebilir ve tek kaynakla doğrulanabilir."
      : "Yayınlamadan önce düzeltilmesi gerekenler var.",
    issues,
    via: "yerel",
  };
}

/**
 * Supabase edge function'ı (supabase/functions/clarity-check) üzerinden AI
 * kontrolü. Ortam değişkenleri yoksa ya da istek başarısızsa yerel kontrole düşer.
 */
export async function clarityCheck(input: ClarityInput): Promise<ClarityVerdict> {
  const local = localClarityCheck(input);
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !key || !local.ok) return local;
  try {
    const res = await fetch(`${url}/functions/v1/clarity-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, apikey: key },
      body: JSON.stringify(input),
    });
    if (!res.ok) return local;
    const data = (await res.json()) as Omit<ClarityVerdict, "via">;
    return { ...data, via: "ai" };
  } catch {
    return local;
  }
}
