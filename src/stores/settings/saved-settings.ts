import { z } from "zod";
import {
  type Settings,
  SettingsSchema,
  ShortcutBindingSchema,
} from "@/lib/types";
import { SETTING_DEFAULTS } from "@/stores/settings/setting-defaults";

const SavedFileSchema = z.record(z.string(), z.unknown());

const defaults: Record<string, unknown> = SETTING_DEFAULTS;

const readableBindings = (raw: unknown) =>
  Object.fromEntries(
    Object.entries(SavedFileSchema.catch({}).parse(raw)).flatMap(
      ([id, binding]) => {
        const parsed = ShortcutBindingSchema.safeParse(binding);
        return parsed.success ? [[id, parsed.data]] : [];
      }
    )
  );

const readableValue = (key: string, schema: z.ZodType, raw: unknown) => {
  if (key === "bindings") {
    return readableBindings(raw);
  }
  // undefined lets the schema's own default apply
  return schema.safeParse(raw).success ? raw : defaults[key];
};

// A corrupt value falls back on its own: one bad key must not cost every setting.
export const parseSavedSettings = (raw: unknown): Settings | null => {
  const saved = SavedFileSchema.safeParse(raw);
  if (!saved.success) {
    return null;
  }
  const repaired = Object.fromEntries(
    Object.entries(SettingsSchema.shape).map(([key, schema]) => [
      key,
      readableValue(key, schema, saved.data[key]),
    ])
  );
  const parsed = SettingsSchema.safeParse(repaired);
  return parsed.success ? parsed.data : null;
};
