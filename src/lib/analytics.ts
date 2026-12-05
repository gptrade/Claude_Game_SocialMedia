/**
 * PostHog analitiği. VITE_POSTHOG_KEY yoksa tamamen kapalıdır ve paket hiç
 * yüklenmez. Huni olayları: onboarding_done → prediction_made → round_completed
 * → reveal_viewed → league_viewed → card_created → paywall_viewed → waitlist_joined
 */
type PH = typeof import("posthog-js").default;

let ph: PH | undefined;
const queue: [string, Record<string, unknown> | undefined][] = [];

export async function initAnalytics(distinctId: string) {
  const key = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
  if (!key) return;
  const { default: posthog } = await import("posthog-js");
  posthog.init(key, {
    api_host: (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || "https://eu.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false,
  });
  posthog.identify(distinctId);
  ph = posthog;
  for (const [e, p] of queue.splice(0)) ph.capture(e, p);
}

export function track(event: string, props?: Record<string, unknown>) {
  if (ph) ph.capture(event, props);
  else if (import.meta.env.VITE_POSTHOG_KEY) queue.push([event, props]);
}
