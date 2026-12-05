import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { dailyCards } from "./cards";
import { activeRoundKey, earnedBadges, POINTS, resolveDay, revealAt } from "./engine";
import type { Answer, Category, GameState, UserCard } from "./types";

const STORAGE_KEY = "signal:v1";

export function newState(handle: string): GameState {
  return {
    version: 1,
    handle,
    interests: [],
    onboarded: false,
    reputation: 0,
    days: {},
    badges: [],
    userCards: [],
    waitlist: { pro: false, experts: [] },
    createdAt: Date.now(),
  };
}

type Action =
  | { type: "onboard"; interests: Category[] }
  | { type: "predict"; roundKey: string; cardId: string; answer: Answer; at: number }
  | { type: "resolveDue"; now: number; force?: string }
  | { type: "createCard"; card: UserCard }
  | { type: "waitlist"; product: "pro" | `expert:${string}` }
  | { type: "inviteBonus"; dayKey: string }
  | { type: "reset"; handle: string };

export function reducer(state: GameState, a: Action): GameState {
  switch (a.type) {
    case "onboard":
      return { ...state, interests: a.interests, onboarded: true };
    case "predict": {
      const day = state.days[a.roundKey] ?? {
        dayKey: a.roundKey,
        cardIds: dailyCards(a.roundKey, state.interests).map((c) => c.id),
        predictions: [],
      };
      if (day.resolved || day.predictions.some((p) => p.cardId === a.cardId)) return state;
      if (!day.cardIds.includes(a.cardId)) return state;
      return {
        ...state,
        days: {
          ...state.days,
          [a.roundKey]: { ...day, predictions: [...day.predictions, { cardId: a.cardId, answer: a.answer, at: a.at }] },
        },
      };
    }
    case "resolveDue": {
      let changed = false;
      let next = { ...state, days: { ...state.days } };
      for (const day of Object.values(state.days).sort((x, y) => x.dayKey.localeCompare(y.dayKey))) {
        if (day.resolved || !day.predictions.length) continue;
        const due = a.force === day.dayKey || a.now >= revealAt(day.dayKey).getTime();
        if (!due) continue;
        const resolved = resolveDay(day, state.userCards);
        const gained = resolved.reduce((s, p) => s + p.points, 0);
        const before = new Set(next.badges);
        next = {
          ...next,
          reputation: Math.max(0, next.reputation + gained),
          days: { ...next.days, [day.dayKey]: { ...day, resolved } },
        };
        const badges = earnedBadges(next);
        next.badges = badges;
        next.days[day.dayKey].newBadges = badges.filter((b) => !before.has(b));
        changed = true;
      }
      return changed ? next : state;
    }
    case "createCard": {
      const next = { ...state, userCards: [a.card, ...state.userCards] };
      return { ...next, badges: earnedBadges(next) };
    }
    case "waitlist":
      if (a.product === "pro") return { ...state, waitlist: { ...state.waitlist, pro: true } };
      return {
        ...state,
        waitlist: { ...state.waitlist, experts: [...new Set([...state.waitlist.experts, a.product.slice(7)])] },
      };
    case "inviteBonus": {
      const key = `invite:${a.dayKey}`;
      if (state.badges.includes(key)) return state;
      // Davet bonusu günde bir kez; rozet listesinde gizli işaret olarak tutulur
      return { ...state, reputation: state.reputation + POINTS.invite, badges: [...state.badges, key] };
    }
    case "reset":
      return newState(a.handle);
  }
}

function load(defaultHandle: string): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as GameState;
      if (s.version === 1) return s;
    }
  } catch {
    /* bozuk kayıt: sıfırdan başla */
  }
  return newState(defaultHandle);
}

interface Ctx {
  state: GameState;
  roundKey: string;
  dispatch: React.Dispatch<Action>;
  predict: (cardId: string, answer: Answer) => void;
}

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ children, defaultHandle, now }: { children: ReactNode; defaultHandle: string; now: Date }) {
  const [state, dispatch] = useReducer(reducer, defaultHandle, load);
  const roundKey = activeRoundKey(now);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Süresi gelen turları çöz (açılışta ve her dakika)
  const minute = Math.floor(now.getTime() / 60000);
  useEffect(() => {
    dispatch({ type: "resolveDue", now: minute * 60000 });
  }, [minute]);

  const predict = useCallback(
    (cardId: string, answer: Answer) => dispatch({ type: "predict", roundKey, cardId, answer, at: Date.now() }),
    [roundKey],
  );

  const value = useMemo(() => ({ state, roundKey, dispatch, predict }), [state, roundKey, predict]);
  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}

export function useGame(): Ctx {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame, GameProvider içinde kullanılmalı");
  return c;
}
