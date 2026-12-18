import { cn } from "@ctrl-ui/react/lib/cn";

// Hover, press and focus for links and cards that are not ctrl-ui buttons; focus-visible is global.
export const textLinkRecipe =
  "rounded-sm transition-[color,opacity,text-decoration-color] hover:text-e-fg-1 active:opacity-70";

// Vertical padding on an inline link grows its touch target to 44 px without moving the line.
export const inlineLinkRecipe = cn(
  textLinkRecipe,
  "pointer-coarse:py-3 font-medium text-e-fg-1 underline decoration-e-edge-strong underline-offset-4 hover:decoration-e-fg-1"
);

export const standaloneLinkRecipe = cn(
  textLinkRecipe,
  "inline-flex pointer-coarse:min-h-11 items-center gap-2 font-medium text-e-fg-1 underline decoration-transparent underline-offset-4 hover:decoration-current"
);

export const linkCardRecipe =
  "group flex h-full flex-col gap-4 rounded-[32px] bg-e-surface p-7 shadow-(--e-card-shadow) transition-[background-color,scale] hover:bg-e-surface-hi active:scale-[0.99]";

export const linkCardCtaRecipe =
  "flex items-center gap-1.5 font-medium text-e-fg-2 transition-[color] group-hover:text-e-fg-1 [&_svg]:transition-[translate] group-hover:[&_svg]:translate-x-0.5";
