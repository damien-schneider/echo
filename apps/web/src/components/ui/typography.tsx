import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function H2({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "mt-14 scroll-m-24 font-semibold text-[22px] text-fg-1 tracking-[-0.2px] first:mt-0",
        className
      )}
      {...props}
    />
  );
}

export function P({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "text-[16px] text-fg-2 leading-[1.65] [&:not(:first-child)]:mt-5",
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
        "mt-5 flex flex-col gap-2.5 text-[16px] text-fg-2 leading-[1.6] [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:top-[0.7em] [&>li]:before:left-1 [&>li]:before:size-[5px] [&>li]:before:rounded-full [&>li]:before:bg-fg-3",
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
        "rounded-md bg-fill-2 px-1.5 py-0.5 font-mono text-[0.85em] text-fg-1",
        className
      )}
      {...props}
    />
  );
}
