// SIGNAL · AI netlik kontrolü (Supabase Edge Function, Deno)
//
// Kullanıcının oluşturduğu tahmin kartını Claude ile kontrol eder:
// soru EVET/HAYIR ile cevaplanabilir mi, ölçülebilir mi, tek kaynakla
// doğrulanabilir mi, kapanış zamanı net mi, zarar/bahis içeriyor mu?
//
// Kurulum:
//   supabase secrets set ANTHROPIC_API_KEY=...
//   supabase functions deploy clarity-check
import Anthropic from "npm:@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const VERDICT_SCHEMA = {
  type: "object",
  properties: {
    ok: { type: "boolean", description: "Kart yayınlanabilir mi" },
    summary: { type: "string", description: "Kullanıcıya gösterilecek tek cümle (Türkçe)" },
    issues: { type: "array", items: { type: "string" }, description: "Düzeltilmesi gerekenler (Türkçe, kısa)" },
    suggestion: { type: "string", description: "Daha net bir soru önerisi; gerek yoksa boş string" },
  },
  required: ["ok", "summary", "issues", "suggestion"],
  additionalProperties: false,
} as const;

const SYSTEM = `Sen SIGNAL adlı bir tahmin oyununun kart editörüsün. Oyunda gerçek para yoktur, yalnızca itibar puanı vardır.
Kullanıcının yazdığı tahmin kartını şu ölçütlere göre değerlendir:
1. Soru EVET ya da HAYIR ile cevaplanabilir olmalı.
2. Sonuç ölçülebilir olmalı: net bir eşik, sonuç ya da sıralama içermeli; "iyi", "çok" gibi yoruma açık ifadeler olmamalı.
3. Belirtilen tek bir doğrulama kaynağıyla kapanış zamanında kesin olarak çözülebilmeli.
4. Kapanış zamanı belli olmalı.
5. Bahis, yatırım tavsiyesi, kişilere yönelik zarar, ölüm, şiddet ya da özel kişiler hakkında soru içermemeli.
Bütün ölçütler sağlanıyorsa ok=true ver. Yanıtları kısa ve Türkçe yaz.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST bekleniyor" }, 405);

  let body: { question?: string; closes?: string; source?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Geçersiz JSON" }, 400);
  }
  const question = String(body.question ?? "").slice(0, 200);
  const closes = String(body.closes ?? "").slice(0, 80);
  const source = String(body.source ?? "").slice(0, 120);
  if (!question) return json({ error: "question gerekli" }, 400);

  const client = new Anthropic(); // ANTHROPIC_API_KEY ortam değişkeninden okunur
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2048,
      output_config: { effort: "low", format: { type: "json_schema", schema: VERDICT_SCHEMA } },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `<kart>\n<soru>${question}</soru>\n<kapanis>${closes}</kapanis>\n<kaynak>${source}</kaynak>\n</kart>`,
        },
      ],
    } as Parameters<typeof client.beta.messages.create>[0]);

    if (response.stop_reason === "refusal") {
      return json({ ok: false, summary: "Bu kart yayınlanamaz.", issues: ["İçerik kurallarına uymuyor."], suggestion: "" });
    }
    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return json({ error: "Boş yanıt" }, 502);
    const verdict = JSON.parse(text.text);
    return json(verdict);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: "Yoğunluk, tekrar dene" }, 429);
    if (err instanceof Anthropic.APIError) return json({ error: `AI hatası (${err.status})` }, 502);
    return json({ error: "Beklenmeyen hata" }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
