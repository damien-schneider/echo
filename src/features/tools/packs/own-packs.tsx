import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { DotIcon } from "@echo/ui/dot-icon";
import { useState } from "react";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { IconAction } from "@/features/controls/icon-action";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { InfoList, InfoRow, RowTag } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { ToolEditor } from "@/features/tools/editor/tool-editor";
import {
  useToolEditorStore,
  useToolFocusReturn,
} from "@/features/tools/editor/tool-editor-store";
import {
  isToolChanged,
  shownTools,
  stepsSummary,
} from "@/features/tools/packs/tool-packs";
import { useOwnToolPacks } from "@/features/tools/packs/use-own-tool-packs";
import type { OwnTool, OwnToolPack } from "@/lib/types";

interface ToolRowProps {
  isNew: boolean;
  packId: string;
  tool: OwnTool;
}

const ToolRow = ({ isNew, packId, tool }: ToolRowProps) => {
  const draft = useToolEditorStore((s) => s.drafts[tool.id]);
  const isOpen = useToolEditorStore((s) => s.openId === tool.id);
  const drop = useToolEditorStore((s) => s.drop);
  const open = useToolEditorStore((s) => s.open);
  const editButton = useToolFocusReturn(tool.id);
  if (isOpen) {
    return (
      <li>
        <ToolEditor draft={draft ?? { packId, tool }} isNew={isNew} />
      </li>
    );
  }
  const name = tool.name.trim() || "New tool";
  return (
    <InfoRow description={stepsSummary(tool.steps)} title={name}>
      {isNew || isToolChanged(tool, draft) ? (
        <>
          <RowTag>{isNew ? "Not created yet" : "Unsaved changes"}</RowTag>
          <ConfirmButton
            label="Discard"
            onConfirm={() => {
              drop(tool.id, isNew ? packId : tool.id);
              return Promise.resolve();
            }}
            size="sm"
            subject={name}
          />
        </>
      ) : null}
      <IconAction
        glyph="pencil"
        label={`Edit ${name}`}
        onClick={() => open(tool.id)}
        ref={editButton}
        size="sm"
      />
    </InfoRow>
  );
};

const PackName = ({
  onRename,
  pack,
}: {
  onRename: (name: string) => void;
  pack: OwnToolPack;
}) => {
  const [name, setName] = useState(pack.name);
  const rename = () => {
    const wanted = name.trim();
    if (wanted === "") {
      setName(pack.name);
    } else if (wanted !== pack.name) {
      onRename(wanted);
    }
  };
  return (
    <Input
      aria-label="Pack name"
      className="min-w-0 flex-1"
      onBlur={rename}
      onChange={(event) => setName(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
      value={name}
    />
  );
};

const Pack = ({ pack }: { pack: OwnToolPack }) => {
  const { changePack, removePack } = useOwnToolPacks();
  const drafts = useToolEditorStore((s) => s.drafts);
  const start = useToolEditorStore((s) => s.start);
  const addButton = useToolFocusReturn(pack.id);
  const tools = shownTools(pack, drafts);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 px-6">
        <PackName
          key={pack.name}
          onRename={(name) => changePack(pack.id, { name })}
          pack={pack}
        />
        <ConfirmButton
          glyph="trash"
          iconOnly
          label="Delete pack"
          onConfirm={() => removePack(pack.id)}
          subject={pack.name}
        />
        <Button
          onClick={() => start(pack.id)}
          ref={addButton}
          size="md"
          variant="surface"
        >
          <DotIcon name="plus" />
          Add tool
        </Button>
        <Switch
          aria-label={`Use ${pack.name}`}
          checked={pack.enabled}
          onCheckedChange={(enabled) => changePack(pack.id, { enabled })}
        />
      </div>
      {tools.length > 0 ? (
        <InfoList label={`Tools in ${pack.name}`}>
          {tools.map(({ isNew, tool }) => (
            <ToolRow isNew={isNew} key={tool.id} packId={pack.id} tool={tool} />
          ))}
        </InfoList>
      ) : null}
    </div>
  );
};

export const OwnPacks = () => {
  const { addPack, packs } = useOwnToolPacks();
  const shown = usePresence(packs, (pack) => pack.id);
  return (
    <div className="flex flex-col gap-5">
      <SettingsSection
        action={
          <Button onClick={addPack} size="md" variant="surface">
            <DotIcon name="plus" />
            New pack
          </Button>
        }
        description="Open your own apps and links by asking for them, or with / in Chat."
        title="Your tools"
      />
      {shown.map(({ item: pack, key, phase }) => (
        <PresenceItem key={key} phase={phase}>
          <Pack pack={pack} />
        </PresenceItem>
      ))}
    </div>
  );
};
