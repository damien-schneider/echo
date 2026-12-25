import { cloudComparisons } from "@/features/compare/data/cloud";
import { openSourceComparisons } from "@/features/compare/data/open-source";
import { paidComparisons } from "@/features/compare/data/paid";
import { platformComparisons } from "@/features/compare/data/platform";
import type { Comparison } from "@/features/compare/types";

export interface ComparisonGroup {
  description: string;
  id: string;
  items: readonly Comparison[];
  label: string;
}

export const comparisonGroups: readonly ComparisonGroup[] = [
  {
    description: "For anyone who doesn’t want their audio in the cloud",
    id: "cloud",
    items: cloudComparisons,
    label: "Cloud apps",
  },
  {
    description: "Free alternatives to paid dictation apps",
    id: "paid",
    items: paidComparisons,
    label: "Paid apps",
  },
  {
    description: "Open-source options, side by side",
    id: "open-source",
    items: openSourceComparisons,
    label: "Open-source apps",
  },
  {
    description: "For people who use more than one operating system",
    id: "platform",
    items: platformComparisons,
    label: "Single-platform apps",
  },
];

export const comparisons = comparisonGroups.flatMap((group) => group.items);

export function findComparison(slug: string) {
  return comparisons.find((comparison) => comparison.slug === slug);
}
