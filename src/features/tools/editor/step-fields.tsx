import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteInputGroup,
  AutocompleteItem,
  AutocompleteList,
} from "@ctrl-ui/react/ui/autocomplete";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import {
  type InstalledApp,
  useInstalledApps,
} from "@/components/settings/keyboard-tracking/use-installed-apps";
import { IconAction } from "@/features/controls/icon-action";
import {
  stepWritten,
  TEXT_PLACE,
  writtenIn,
} from "@/features/tools/packs/tool-packs";
import type { OwnToolStep } from "@/lib/types";

const EMPTY_STEP: OwnToolStep = { kind: "open_app", name: "" };

interface StepFieldProps {
  apps: InstalledApp[];
  label: string;
  onChange: (step: OwnToolStep) => void;
  step: OwnToolStep;
}

const StepField = ({ apps, label, onChange, step }: StepFieldProps) => {
  const names = apps.map((app) => app.name);
  // a full name has nothing left to suggest, and the list would cover the next button
  const suggestsApps =
    step.kind === "open_app" && apps.length > 0 && !names.includes(step.name);
  return (
    <Autocomplete
      items={apps}
      itemToStringValue={(app: InstalledApp) => app.name}
      onValueChange={(written: string) => onChange(stepWritten(written, names))}
      value={writtenIn(step)}
    >
      <AutocompleteInputGroup className="h-9 w-full">
        <AutocompleteInput
          aria-label={label}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder="An app, or a link like linear.app"
          spellCheck={false}
        />
      </AutocompleteInputGroup>
      {suggestsApps ? (
        <AutocompleteContent>
          <AutocompleteEmpty>No app with this name.</AutocompleteEmpty>
          <AutocompleteList>
            {(app: InstalledApp) => (
              <AutocompleteItem key={app.bundleId} value={app}>
                {app.name}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      ) : null}
    </Autocomplete>
  );
};

interface StepFieldsProps {
  onChange: (steps: OwnToolStep[]) => void;
  steps: OwnToolStep[];
}

export const StepFields = ({ onChange, steps }: StepFieldsProps) => {
  const apps = useInstalledApps([]);
  return (
    <div className="flex flex-col gap-2">
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {steps.map((step, index) => {
          const label = `Step ${index + 1}`;
          return (
            <li className="flex items-center gap-2" key={label}>
              <span className="type-row-desc w-10 shrink-0 text-e-fg-3">
                {index === 0 ? "Open" : "Then"}
              </span>
              <div className="min-w-0 flex-1">
                <StepField
                  apps={apps.choices}
                  label={`${label}: app or link`}
                  onChange={(changed) => onChange(steps.with(index, changed))}
                  step={step}
                />
              </div>
              {steps.length > 1 ? (
                <IconAction
                  glyph="close"
                  label={`Remove step ${index + 1}`}
                  onClick={() => onChange(steps.toSpliced(index, 1))}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="flex items-center gap-3">
        <Button
          onClick={() => onChange([...steps, EMPTY_STEP])}
          size="sm"
          variant="ghost"
        >
          <DotIcon name="plus" />
          Add step
        </Button>
        <p className="type-row-desc text-e-fg-3">
          In a link, {TEXT_PLACE} becomes the words you ask with.
        </p>
      </div>
    </div>
  );
};
