import { useEffect, useState } from "react";
import { TabBar, Toast, type Tab } from "./components/ui";
import { cardById, dailyCards } from "./game/cards";
import { dayKeyOf, resolvedDays } from "./game/engine";
import { leagueTable } from "./game/league";
import { useGame } from "./game/store";
import { track } from "./lib/analytics";
import { haptic, shareInvite } from "./lib/telegram";
import { CreateCard } from "./screens/CreateCard";
import { Done } from "./screens/Done";
import { Expert } from "./screens/Expert";
import { League } from "./screens/League";
import { Onboarding } from "./screens/Onboarding";
import { Paywall } from "./screens/Paywall";
import { Profile } from "./screens/Profile";
import { Reveal } from "./screens/Reveal";
import { Today } from "./screens/Today";

type Overlay = null | { kind: "create" } | { kind: "expert"; handle: string } | { kind: "paywall" };

const SEEN_KEY = "signal:seenReveals";
const DEMO = import.meta.env.DEV || new URLSearchParams(location.search).has("demo");
const INVITE_URL = (import.meta.env.VITE_INVITE_URL as string | undefined) || location.origin + location.pathname;

export function App({ now }: { now: Date }) {
  const { state, roundKey, dispatch, predict } = useGame();
  const [tab, setTab] = useState<Tab>("today");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>(() => JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));

  useEffect(() => localStorage.setItem(SEEN_KEY, JSON.stringify(seen)), [seen]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  if (!state.onboarded) {
    return (
      <div className="app">
        <Onboarding
          onDone={(interests) => {
            dispatch({ type: "onboard", interests });
            track("onboarding_done", { interests });
          }}
        />
      </div>
    );
  }

  const day = state.days[roundKey];
  const cards = day ? day.cardIds.map((id) => cardById(id)!).filter(Boolean) : dailyCards(roundKey, state.interests);
  const predictions = day?.predictions ?? [];
  const unseenReveal = resolvedDays(state).filter((d) => !seen.includes(d.dayKey)).pop();
  const rank = leagueTable(state, now).rows.find((r) => r.isYou)!.rank;

  const goTab = (t: Tab) => {
    if (t === "create") {
      setOverlay({ kind: "create" });
      return;
    }
    setOverlay(null);
    setTab(t);
    if (t === "league") track("league_viewed", { rank });
  };

  const invite = async () => {
    const r = await shareInvite("SIGNAL'de bugünün 5 kartında kapışalım mı? Benim tahminlerim hazır.", INVITE_URL);
    if (r !== "none") {
      dispatch({ type: "inviteBonus", dayKey: dayKeyOf(now) });
      setToast(r === "copied" ? "Davet bağlantısı kopyalandı · +100 itibar" : "Davet gönderildi · +100 itibar");
      track("invite_sent", { method: r });
    }
  };

  let body: JSX.Element;
  if (overlay?.kind === "create") {
    body = (
      <CreateCard
        handle={state.handle}
        onBack={() => setOverlay(null)}
        onPublish={(card) => {
          dispatch({ type: "createCard", card });
          track("card_created", { category: card.category });
          setOverlay(null);
          setTab("profile");
          setToast("Kartın incelemeye gönderildi");
        }}
      />
    );
  } else if (overlay?.kind === "expert") {
    const h = overlay.handle;
    body = (
      <Expert
        handle={h}
        subscribed={state.waitlist.experts.includes(h)}
        onBack={() => setOverlay(null)}
        onPro={() => {
          setOverlay({ kind: "paywall" });
          track("paywall_viewed", { from: "expert" });
        }}
        onSubscribe={() => {
          dispatch({ type: "waitlist", product: `expert:${h}` });
          track("waitlist_joined", { product: "expert", expert: h });
          haptic.success();
          setToast("Abonelik açılınca ilk sen haberdar olacaksın");
        }}
      />
    );
  } else if (overlay?.kind === "paywall") {
    body = (
      <Paywall
        joined={state.waitlist.pro}
        onClose={() => setOverlay(null)}
        onJoin={() => {
          dispatch({ type: "waitlist", product: "pro" });
          track("waitlist_joined", { product: "pro" });
          haptic.success();
          setToast("Erken erişim listesine eklendin");
        }}
      />
    );
  } else if (tab === "today" && unseenReveal) {
    body = (
      <Reveal
        day={unseenReveal}
        state={state}
        leagueRank={rank}
        onContinue={() => {
          setSeen((s) => [...s, unseenReveal.dayKey]);
          track("reveal_viewed", { day: unseenReveal.dayKey });
          goTab("league");
        }}
      />
    );
  } else if (tab === "today" && predictions.length < cards.length && !day?.resolved) {
    body = (
      <Today
        cards={cards}
        answered={predictions.length}
        isFirstEver={Object.keys(state.days).length === 0}
        onAnswer={(card, answer) => {
          predict(card.id, answer);
          track("prediction_made", { category: card.category, answer, index: predictions.length + 1 });
          if (predictions.length + 1 === cards.length) track("round_completed", { round: roundKey });
        }}
      />
    );
  } else if (tab === "today") {
    body = (
      <Done
        roundKey={roundKey}
        now={now}
        cards={cards}
        predictions={predictions}
        isToday={roundKey === dayKeyOf(now)}
        resolved={!!day?.resolved}
        onInvite={invite}
        onLeague={() => goTab("league")}
        onDemoReveal={DEMO && !day?.resolved ? () => dispatch({ type: "resolveDue", now: now.getTime(), force: roundKey }) : undefined}
      />
    );
  } else if (tab === "league") {
    body = <League state={state} now={now} onExpert={(handle) => setOverlay({ kind: "expert", handle })} />;
  } else {
    body = (
      <Profile
        state={state}
        onCreate={() => setOverlay({ kind: "create" })}
        onPro={() => {
          setOverlay({ kind: "paywall" });
          track("paywall_viewed", { from: "profile" });
        }}
      />
    );
  }

  const showTabs = !overlay && !(tab === "today" && unseenReveal);
  return (
    <div className="app">
      {body}
      {showTabs && <TabBar tab={tab} onTab={goTab} />}
      <Toast text={toast} />
    </div>
  );
}
