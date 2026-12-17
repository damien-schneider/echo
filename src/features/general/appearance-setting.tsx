import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { useTheme } from "next-themes";
import { SettingRow } from "@/features/settings/setting-row";

const THEMES = [
  { label: "System", value: "system" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
] as const;

const isThemeValue = (value: unknown) =>
  THEMES.some((theme) => theme.value === value);

export function AppearanceSetting() {
  const { theme, setTheme } = useTheme();
  return (
    <SettingRow
      description="Follow the system, or pick one."
      title="Appearance"
    >
      <Tabs
        onValueChange={(value) => {
          if (typeof value === "string" && isThemeValue(value)) {
            setTheme(value);
          }
        }}
        value={theme ?? "system"}
      >
        <TabsList aria-label="Appearance" size="sm">
          {THEMES.map(({ label, value }) => (
            <TabsTab key={value} value={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </SettingRow>
  );
}
