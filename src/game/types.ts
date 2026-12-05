export type Category =
  | "piyasa"
  | "kripto"
  | "futbol"
  | "trend"
  | "teknoloji"
  | "gundem"
  | "doviz"
  | "espor"
  | "dizi";

export type Answer = "EVET" | "HAYIR";

export interface Card {
  id: string;
  category: Category;
  question: string;
  /** "Kapanış 18:00" gibi kartta gösterilen kısa metin */
  closesLabel: string;
  /** Doğrulama kaynağı (kullanıcı kartlarında zorunlu) */
  source: string;
  /** Topluluğun EVET oranı, 0-100 (MVP'de tohumlanmış) */
  communityYes: number;
  /** Kaç kişi tahmin etti (MVP'de tohumlanmış) */
  predictors: number;
  /** Kartı oluşturan kullanıcı; sistem kartlarında yok */
  author?: string;
}

export interface Prediction {
  cardId: string;
  answer: Answer;
  at: number;
}

export interface ResolvedPrediction extends Prediction {
  outcome: Answer;
  correct: boolean;
  points: number;
}

/** Bir günün kaydı. dayKey: "YYYY-MM-DD" (yerel saat) */
export interface DayRecord {
  dayKey: string;
  cardIds: string[];
  predictions: Prediction[];
  resolved?: ResolvedPrediction[];
  /** Bu gün açılan rozetler */
  newBadges?: string[];
}

export interface UserCard extends Card {
  createdAt: number;
  closesAt: string;
  status: "yayında" | "incelemede";
}

export interface GameState {
  version: 1;
  handle: string;
  interests: Category[];
  onboarded: boolean;
  reputation: number;
  days: Record<string, DayRecord>;
  badges: string[];
  userCards: UserCard[];
  /** Pro / uzman aboneliği için bekleme listesine katıldı mı */
  waitlist: { pro: boolean; experts: string[] };
  createdAt: number;
}
