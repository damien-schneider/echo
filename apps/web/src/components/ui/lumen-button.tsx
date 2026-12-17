import {
  Button,
  ButtonLink,
  type ButtonLinkProps,
  type ButtonProps,
} from "@ctrl-ui/react/ui/button";

export type LumenTone = "primary" | "raised" | "ghost";
export type LumenSize = "sm" | "md" | "lg";

interface LumenAppearance {
  size?: LumenSize;
  tone?: LumenTone;
}

type LumenButtonProps = Omit<ButtonProps, "size" | "tone" | "variant"> &
  LumenAppearance;
type LumenButtonLinkProps = Omit<ButtonLinkProps, "size" | "tone" | "variant"> &
  LumenAppearance;

export function LumenButton({
  tone = "raised",
  size = "md",
  ...props
}: LumenButtonProps) {
  return (
    <Button
      data-lumen-size={size}
      data-lumen-tone={tone}
      size={size}
      variant="quiet"
      {...props}
    />
  );
}

export function LumenButtonLink({
  tone = "raised",
  size = "md",
  ...props
}: LumenButtonLinkProps) {
  return (
    <ButtonLink
      data-lumen-size={size}
      data-lumen-tone={tone}
      size={size}
      variant="quiet"
      {...props}
    />
  );
}
