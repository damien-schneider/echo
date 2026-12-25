import type { ReactNode } from "react";

export interface ComparisonRow {
  competitor: string;
  echo: string;
  echoPositive: boolean;
  feature: string;
}

export interface WinCard {
  description: string;
  title: string;
}

export interface Comparison {
  /** Chips on the /vs index card. */
  badges: readonly string[];
  cards: readonly WinCard[];
  cardsTitle: string;
  competitor: string;
  ctaCredit?: ReactNode;
  ctaText?: string;
  ctaTitle: string;
  /** Meta and share description. */
  description: string;
  highlights: readonly string[];
  highlightsLabel?: string;
  intro: ReactNode;
  muted: string;
  note?: string;
  rows: readonly ComparisonRow[];
  slug: string;
  /** Text on the /vs index card. */
  summary: string;
  title: string;
}
