# SIGNAL

Her gün 5 tahmin kartı, akşam 18:30'da sonuçlar, haftalık ligler ve itibar profili.
Web'de ve **Telegram Mini App** olarak çalışır. **Gerçek para yok, yalnızca puan.**

## Çekirdek döngü

1. **İlgi seçimi** — en az 3 kategori, kayıt/e-posta yok (misafir profil).
2. **Günün 5 kartı** — EVET/HAYIR için kaydır ya da butona bas. Topluluk oranı canlı görünür.
3. **Bekleme** — 18:30'daki reveal'a geri sayım, arkadaşını meydan okumaya çağır (+100 itibar, günde 1).
4. **Akşam reveal** — sonuçlar tek tek açılır. Doğru **+60**, yanlış **−20** itibar.
5. **Haftalık lig** — 30 kişilik lig, ilk 10 yükselir, 26-30 düşer (Bronz → Gümüş → Altın → Elmas → Usta).
6. **Profil** — itibar, isabet, gün serisi, kategori isabeti, rozetler.
7. **Kart oluştur** — kullanıcı kendi kartını yazar; yayından önce **AI netlik kontrolü**.
8. **Uzman profili** — 49₺/ay abonelik (şimdilik bekleme listesi).
9. **Signal Pro** — 199₺/ay, üst %5 akışı + AI özeti (şimdilik bekleme listesi).

18:30'dan sonra açan kullanıcı ertesi günün kartlarını oynar; sonuçları ertesi gün 18:30'da açılır.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:5173 (geliştirmede "Demo: sonuçları şimdi aç" butonu görünür)
npm test           # oyun motoru testleri
npm run build      # dist/ — herhangi bir statik hosta (Vercel, Netlify, Cloudflare Pages) yüklenebilir
```

Canlı ortamda demo butonunu görmek için adrese `?demo` ekle.

## Telegram Mini App olarak yayınlama

1. `npm run build` çıktısını HTTPS bir adrese yükle (ör. Vercel).
2. Telegram'da [@BotFather](https://t.me/BotFather) → `/newbot` ile bot oluştur.
3. `/newapp` (ya da Bot Settings → Configure Mini App) ile Web App URL'si olarak yüklediğin adresi ver.
4. İstersen `.env` içinde `VITE_INVITE_URL=https://t.me/<bot>/<app>` ayarla; davet linkleri Telegram'a yönlenir.

Uygulama Telegram içinde açılınca kullanıcı adını alır, tam ekrana geçer ve kaydırmalarda titreşim verir. Telegram dışında normal web uygulaması gibi çalışır.

## Ortam değişkenleri (`.env`)

| Değişken | Ne işe yarar |
| --- | --- |
| `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST` | PostHog analitiği (boşsa kapalı) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | AI netlik kontrolü edge function'ı (boşsa yerel kontrol) |
| `VITE_INVITE_URL` | Davet bağlantısı (varsayılan: uygulamanın kendi adresi) |

PostHog huni olayları: `onboarding_done → prediction_made → round_completed → reveal_viewed → league_viewed → card_created → paywall_viewed → waitlist_joined`, ayrıca `invite_sent`.

## Supabase

- `supabase/migrations/0001_signal_init.sql` — profiller, kartlar, günlük desteler, tahminler, ligler, bekleme listesi ve RLS kuralları.
- `supabase/functions/clarity-check` — kullanıcı kartını Claude ile kontrol eder (EVET/HAYIR'a uygun mu, ölçülebilir mi, tek kaynakla doğrulanabilir mi, bahis/zarar içeriyor mu).

```bash
supabase db push
supabase secrets set ANTHROPIC_API_KEY=...
supabase functions deploy clarity-check
```

## MVP'de bilinçli olarak basit tutulanlar

- **Veri tarayıcıda (localStorage).** Supabase şeması hazır; kullanıcı/tahmin senkronu bir sonraki adım.
- **Sonuçlar simüle.** Kart sonuçları deterministik olarak üretilir (`src/game/engine.ts → simulatedOutcome`). Gerçek veri kaynaklarına (BIST, kripto, maç sonuçları) bağlanınca yalnızca bu fonksiyon değişir.
- **Lig rakipleri bot.** Gerçek kullanıcı sayısı oluşana kadar tohumlu botlar (`src/game/league.ts`).
- **Ödeme yok.** Pro ve uzman abonelikleri bekleme listesi topluyor; ilgi PostHog'dan ölçülür.

## Yapı

```
src/game/      oyun motoru (kart bankası, zamanlama, puan, seri, rozet, lig, netlik kontrolü) + testler
src/screens/   9 ekran (Figma "SIGNAL · Tam akış" sayfasıyla birebir sırada)
src/lib/       Telegram köprüsü, PostHog
supabase/      şema + edge function
```

Yatırım tavsiyesi değildir.
