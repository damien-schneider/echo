import type {
  BuiltinPack,
  OwnTool,
  OwnToolPack,
  OwnToolStep,
} from "@/lib/types";

/// Where the words of the request go in a link; the backend fills it in.
export const TEXT_PLACE = "{text}";

export interface ToolDraft {
  packId: string;
  tool: OwnTool;
}

export type ToolDrafts = Record<string, ToolDraft>;

export const withPack = (
  packs: OwnToolPack[],
  id: string,
  change: Partial<Pick<OwnToolPack, "enabled" | "name">>
) => packs.map((pack) => (pack.id === id ? { ...pack, ...change } : pack));

export const withoutPack = (packs: OwnToolPack[], id: string) =>
  packs.filter((pack) => pack.id !== id);

const toolsWith = (tools: OwnTool[], changed: OwnTool) =>
  tools.some((tool) => tool.id === changed.id)
    ? tools.map((tool) => (tool.id === changed.id ? changed : tool))
    : [...tools, changed];

export const withTool = (
  packs: OwnToolPack[],
  packId: string,
  changed: OwnTool
) =>
  packs.map((pack) =>
    pack.id === packId
      ? { ...pack, tools: toolsWith(pack.tools, changed) }
      : pack
  );

export const withoutTool = (packs: OwnToolPack[], id: string) =>
  packs.map((pack) => ({
    ...pack,
    tools: pack.tools.filter((tool) => tool.id !== id),
  }));

export const writtenIn = (step: OwnToolStep) =>
  step.kind === "open_app" ? step.name : step.link;

const writtenTool = ({ name, steps, used_when }: OwnTool) =>
  JSON.stringify([
    name,
    used_when,
    ...steps.map((s) => [s.kind, writtenIn(s)]),
  ]);

/** Typing the saved words back leaves nothing to save. */
export const isToolChanged = (saved: OwnTool, draft: ToolDraft | undefined) =>
  draft !== undefined && writtenTool(draft.tool) !== writtenTool(saved);

export const shownTools = (pack: OwnToolPack, drafts: ToolDrafts) => {
  const saved = new Set(pack.tools.map((tool) => tool.id));
  const started = Object.values(drafts).filter(
    ({ packId, tool }) => packId === pack.id && !saved.has(tool.id)
  );
  return [
    ...pack.tools.map((tool) => ({ isNew: false, tool })),
    ...started.map(({ tool }) => ({ isNew: true, tool })),
  ];
};

export const packSwitched = (
  turnedOff: BuiltinPack[],
  pack: BuiltinPack,
  isOn: boolean
) => {
  const others = turnedOff.filter((id) => id !== pack);
  return isOn ? others : [...others, pack];
};

export const takesText = (tool: OwnTool) =>
  tool.steps.some(
    (step) => step.kind === "open_link" && step.link.includes(TEXT_PLACE)
  );

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;
const READS_AS_SITE = /^[^\s/]+\.[a-z]{2,}(\/|$)/i;

/** `installed`: draw.io is an app for whoever has it, a site for everyone else. */
export const stepWritten = (
  written: string,
  installed: readonly string[]
): OwnToolStep => {
  const target = written.trim();
  const isApp = installed.some(
    (name) => name.toLowerCase() === target.toLowerCase()
  );
  return !isApp && (HAS_SCHEME.test(target) || READS_AS_SITE.test(target))
    ? { kind: "open_link", link: written }
    : { kind: "open_app", name: written };
};

const readyStep = (step: OwnToolStep): OwnToolStep => {
  if (step.kind === "open_app") {
    return step;
  }
  const link = step.link.trim();
  return { ...step, link: HAS_SCHEME.test(link) ? link : `https://${link}` };
};

/** Echo opens whole links, and people write the short ones. */
export const readyTool = (tool: OwnTool): OwnTool => ({
  ...tool,
  steps: tool.steps.map(readyStep),
});

const stepTarget = (step: OwnToolStep) => {
  if (step.kind === "open_app") {
    return step.name;
  }
  return URL.parse(step.link)?.host || step.link;
};

export const stepsSummary = (steps: OwnToolStep[]) =>
  `Opens ${steps.map(stepTarget).join(", then ")}`;
