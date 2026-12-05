/** Telegram Mini App köprüsü. Telegram dışında (normal web) her şey sessizce no-op. */

interface TgWebApp {
  initData: string;
  initDataUnsafe?: { user?: { id: number; username?: string; first_name?: string } };
  colorScheme?: "light" | "dark";
  ready(): void;
  expand(): void;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  HapticFeedback?: {
    impactOccurred(style: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
    notificationOccurred(type: "error" | "success" | "warning"): void;
    selectionChanged(): void;
  };
  BackButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  openTelegramLink?(url: string): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

export const tg: TgWebApp | undefined =
  typeof window !== "undefined" && window.Telegram?.WebApp?.initData ? window.Telegram.WebApp : undefined;

export const isTelegram = !!tg;

export function initTelegram() {
  if (!tg) return;
  tg.ready();
  tg.expand();
  tg.setHeaderColor?.("#07090A");
  tg.setBackgroundColor?.("#07090A");
}

export function telegramHandle(): string | undefined {
  const u = tg?.initDataUnsafe?.user;
  return u?.username ?? u?.first_name?.toLowerCase().replace(/[^a-z0-9._]/g, "");
}

export const haptic = {
  tap: () => tg?.HapticFeedback?.selectionChanged(),
  swipe: () => tg?.HapticFeedback?.impactOccurred("medium"),
  success: () => tg?.HapticFeedback?.notificationOccurred("success"),
  error: () => tg?.HapticFeedback?.notificationOccurred("error"),
};

/** Telegram içinde paylaş penceresi, web'de Web Share API ya da panoya kopyala. */
export async function shareInvite(text: string, url: string): Promise<"shared" | "copied" | "none"> {
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    return "shared";
  }
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch {
      return "none";
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    return "none";
  }
}
