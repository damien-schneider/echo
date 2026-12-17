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

export interface ComparePageContent {
  cards: readonly WinCard[];
  cardsTitle: string;
  competitor: string;
  ctaCredit?: ReactNode;
  ctaText: string;
  ctaTitle: string;
  highlights: readonly string[];
  highlightsLabel: string;
  intro: ReactNode;
  muted: string;
  note?: ReactNode;
  rows: readonly ComparisonRow[];
  title: string;
}
