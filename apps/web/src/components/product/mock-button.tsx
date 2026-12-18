import { Button, type ButtonVariant } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";

interface MockButtonProps {
  children: ReactNode;
  className?: string;
  iconOnly?: boolean;
  variant?: ButtonVariant;
}

// Product mock-ups render the app's real skinned Button, inert: a span outside the tab order.
export function MockButton({
  children,
  className,
  iconOnly = false,
  variant = "surface",
}: MockButtonProps) {
  return (
    <Button
      aria-hidden="true"
      className={className}
      iconOnly={iconOnly}
      nativeButton={false}
      render={<span />}
      size="sm"
      tabIndex={-1}
      variant={variant}
    >
      {children}
    </Button>
  );
}
