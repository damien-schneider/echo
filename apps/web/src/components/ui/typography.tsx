import { cn } from "@ctrl-ui/react/lib/cn";
import type { ComponentProps, ReactNode } from "react";
import { inlineLinkRecipe } from "@/components/ui/interactive";

export function H2({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "type-prose-heading mt-14 scroll-m-24 text-e-fg-1 first:mt-0",
        className
      )}
      {...props}
    />
  );
}

// This face has a wide zero, so 54ch holds about 72 characters of body text a line.
const PARAGRAPH_STYLES = {
  body: "type-copy max-w-[54ch] leading-[1.65]",
  legal: "type-body-sm max-w-[60ch] uppercase leading-[1.7] tracking-wide",
} as const;

interface ParagraphProps extends ComponentProps<"p"> {
  variant?: keyof typeof PARAGRAPH_STYLES;
}

export function P({ className, variant = "body", ...props }: ParagraphProps) {
  return (
    <p
      className={cn(
        "text-e-fg-2 [&:not(:first-child)]:mt-5",
        PARAGRAPH_STYLES[variant],
        className
      )}
      {...props}
    />
  );
}

export function List({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "type-copy mt-5 flex max-w-[54ch] flex-col gap-2.5 text-e-fg-2 leading-[1.65] [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:top-[0.7em] [&>li]:before:left-1 [&>li]:before:size-[5px] [&>li]:before:rounded-full [&>li]:before:bg-e-fg-3",
        className
      )}
      {...props}
    />
  );
}

export function InlineCode({ className, ...props }: ComponentProps<"code">) {
  return (
    <code
      className={cn(
        "rounded-md bg-e-fill-2 px-1.5 py-0.5 font-mono text-[0.85em] text-e-fg-1",
        className
      )}
      {...props}
    />
  );
}

interface TextLinkProps extends ComponentProps<"a"> {
  children: ReactNode;
  href: string;
}

/** Links to other sites open in a new tab. */
export function TextLink({
  children,
  className,
  href,
  ...props
}: TextLinkProps) {
  const external = href.startsWith("http");
  return (
    <a
      className={cn(inlineLinkRecipe, className)}
      href={href}
      rel={external ? "noopener noreferrer" : undefined}
      target={external ? "_blank" : undefined}
      {...props}
    >
      {children}
    </a>
  );
}
