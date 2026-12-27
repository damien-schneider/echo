import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  findVisualCppRuntime,
  placeWindowsLibraries,
} from "./windows-libraries";

let sandbox = "";

beforeEach(async () => {
  sandbox = await mkdtemp(join(tmpdir(), "windows-libraries-"));
});

afterEach(async () => {
  await rm(sandbox, { force: true, recursive: true });
});

const writeFiles = async (folder: string, names: readonly string[]) => {
  for (const name of names) {
    const path = join(sandbox, folder, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, name);
  }
  return join(sandbox, folder);
};

test("the newest Visual C++ runtime of the target is picked, never another library", async () => {
  const redist = await writeFiles("MSVC", [
    "14.9.1/x64/Microsoft.VC140.CRT/msvcp140.dll",
    "14.52.2/arm64/Microsoft.VC145.CRT/msvcp140.dll",
    "14.52.2/x64/Microsoft.VC145.CRT/msvcp140.dll",
    "14.52.2/x64/Microsoft.VC145.MFC/mfc140.dll",
    "14.52.2/debug_nonredist/x64/Microsoft.VC145.DebugCRT/msvcp140d.dll",
    "v145/vc_redist.x64.exe",
  ]);

  expect(await findVisualCppRuntime(redist, "x64")).toBe(
    join(redist, "14.52.2", "x64", "Microsoft.VC145.CRT")
  );
});

test("a Visual Studio without the runtime of the target stops the build", async () => {
  const redist = await writeFiles("MSVC", [
    "14.52.2/x64/Microsoft.VC145.CRT/msvcp140.dll",
  ]);

  await expect(findVisualCppRuntime(redist, "arm64")).rejects.toThrow("arm64");
});

test("Echo and its language model server each find their libraries beside them", async () => {
  const visualCpp = await writeFiles("crt", [
    "msvcp140.dll",
    "vcruntime140.dll",
  ]);
  const vulkanFiles = [
    join(await writeFiles("vulkan", ["vulkan-1.dll"]), "vulkan-1.dll"),
  ];
  const besideServer = await writeFiles("server", ["llama-server.exe"]);
  const besideEcho = await writeFiles("echo", ["left-by-another-build.dll"]);

  await placeWindowsLibraries({
    besideEcho,
    besideServer,
    visualCpp,
    vulkanFiles,
  });

  expect((await readdir(besideEcho)).sort()).toEqual([
    "msvcp140.dll",
    "vcruntime140.dll",
    "vulkan-1.dll",
  ]);
  expect((await readdir(besideServer)).sort()).toEqual([
    "llama-server.exe",
    "msvcp140.dll",
    "vcruntime140.dll",
  ]);
});
