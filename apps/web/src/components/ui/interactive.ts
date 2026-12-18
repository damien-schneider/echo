// Hover, press and focus for links and cards that are not ctrl-ui buttons; focus-visible is global.
export const textLinkRecipe =
  "rounded-sm transition-[color,opacity] hover:text-e-fg-1 active:opacity-70";

export const linkCardRecipe =
  "group flex h-full flex-col gap-4 rounded-[32px] bg-e-surface p-7 shadow-(--e-card-shadow) transition-[background-color,scale] hover:bg-e-surface-hi active:scale-[0.99]";

// The card's call to action brightens and its chevron leans forward with the card hover.
export const linkCardCtaRecipe =
  "flex items-center gap-1.5 font-medium text-e-fg-2 transition-colors group-hover:text-e-fg-1 [&_svg]:transition-transform group-hover:[&_svg]:translate-x-0.5";
