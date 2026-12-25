import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@ctrl-ui/react/lib/cn";
import { type ReactNode, useId } from "react";
import { SettingsSection } from "@/features/settings/settings-section";

interface ChoiceListProps<Value extends string> {
  children: ReactNode;
  description?: string;
  disabled?: boolean;
  onValueChange: (value: Value) => void;
  title: string;
  /** null while nothing can be in use yet. */
  value: Value | null;
}

/** A titled question answered by picking one of its rows. */
export function ChoiceList<Value extends string>({
  children,
  description,
  disabled,
  onValueChange,
  title,
  value,
}: ChoiceListProps<Value>) {
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection description={description} title={title} />
      <RadioGroup<Value | null>
        aria-label={title}
        className="settings-panel flex flex-col gap-0.5"
        disabled={disabled}
        onValueChange={(picked) => {
          if (picked !== null) {
            onValueChange(picked);
          }
        }}
        value={value}
      >
        {children}
      </RadioGroup>
    </div>
  );
}

const RadioMark = () => (
  <Radio.Indicator className="size-[7px] rounded-full bg-e-on-lit" />
);

interface ChoiceRowProps {
  /** Button for what must happen first: Download, Resume, Repair. */
  action?: ReactNode;
  description?: ReactNode;
  /** Short figure on the right, e.g. the size of a model. */
  detail?: string;
  disabled?: boolean;
  /** Under the text while something runs. */
  progress?: ReactNode;
  title: string;
  /** "status" when the description is live text, "error" when it is a failure. */
  tone?: "error" | "status";
  value: string;
}

/** One answer of a ChoiceList: the whole row picks it, its look never depends on being picked. */
export function ChoiceRow({
  action,
  description,
  detail,
  disabled,
  progress,
  title,
  tone,
  value,
}: ChoiceRowProps) {
  const id = useId();
  return (
    <div className="hover-fill relative flex gap-3 rounded-(--radius-panel) px-2.5 py-3 [--hover-fill:var(--e-fill-1)] has-data-checked:bg-e-fill-2 has-data-checked:[--hover-fill:var(--e-fill-2)] has-data-disabled:[--hover-fill:transparent]">
      <Radio.Root
        aria-describedby={`${id}-description`}
        aria-labelledby={`${id}-title`}
        className="row-target flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-e-fg-3 transition-colors data-disabled:cursor-default data-checked:border-e-lit data-disabled:not-data-checked:border-e-fill-3 data-checked:bg-e-lit"
        disabled={disabled}
        value={value}
      >
        <RadioMark />
      </Radio.Root>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <span className="type-row-label text-e-fg-1" id={`${id}-title`}>
              {title}
            </span>
            {description ? (
              <p
                className={cn(
                  "type-row-desc",
                  tone === "error" ? "text-e-rec-text" : "text-e-fg-2"
                )}
                id={`${id}-description`}
                role={tone ? "status" : undefined}
              >
                {description}
              </p>
            ) : null}
          </div>
          {detail ? (
            <span className="type-mono shrink-0 text-e-fg-2">{detail}</span>
          ) : null}
          <div className="relative z-1 empty:hidden">{action}</div>
        </div>
        {progress}
      </div>
    </div>
  );
}
