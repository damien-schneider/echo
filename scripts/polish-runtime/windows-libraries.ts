import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import {
  downloadArchive,
  execFileAsync,
  extractArchive,
} from "./pinned-archive";

const vulkanVersion = "1.4.309.0";
const vulkanBase = `https://sdk.lunarg.com/sdk/download/${vulkanVersion}`;

const vulkanLoaders = [
  {
    arch: "arm64",
    files: ["vulkan-1.dll", "VulkanRT-License.txt"],
    folder: `VulkanRT-ARM64-${vulkanVersion}-Components`,
    sha256: "b972d58bd0cdfc7cc26a47634c35e4737390aed1f69f9f16571e13da8a5e65cc",
    url: `${vulkanBase}/warm/vulkan-runtime-components.zip`,
  },
  {
    arch: "x64",
    files: ["x64/vulkan-1.dll", "VulkanRT-License.txt"],
    folder: `VulkanRT-${vulkanVersion}-Components`,
    sha256: "7d969f4d7b44e387667d3148f61559497c22d50cbe3d50adc9e5409afbce2df1",
    url: `${vulkanBase}/windows/vulkan-runtime-components.zip`,
  },
] satisfies ReadonlyArray<{
  arch: NodeJS.Architecture;
  files: readonly string[];
  folder: string;
  sha256: string;
  url: string;
}>;

const visualCppComponent =
  "Microsoft.VisualStudio.Component.VC.Redist.14.Latest";
const visualCppFolder = /^Microsoft\.VC\d+\.CRT$/;
const versionFolder = /^\d+\./;

const findVisualCppRedist = async () => {
  // Microsoft keeps vswhere at this path for every Visual Studio version.
  const vswhere = join(
    process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
    "Microsoft Visual Studio",
    "Installer",
    "vswhere.exe"
  );
  const { stdout } = await execFileAsync(vswhere, [
    "-latest",
    "-prerelease",
    "-products",
    "*",
    "-requires",
    visualCppComponent,
    "-property",
    "installationPath",
    "-utf8",
  ]);
  const visualStudio = stdout.trim();
  if (!visualStudio) {
    throw new Error(`No Visual Studio has the component ${visualCppComponent}`);
  }
  return join(visualStudio, "VC", "Redist", "MSVC");
};

const newestFirst = (left: string, right: string) =>
  right.localeCompare(left, "en", { numeric: true });

export const findVisualCppRuntime = async (
  redist: string,
  arch: NodeJS.Architecture
) => {
  const versions = (await readdir(redist))
    .filter((name) => versionFolder.test(name))
    .sort(newestFirst);
  for (const version of versions) {
    const libraries = join(redist, version, arch);
    const names = await readdir(libraries).catch(() => []);
    const runtime = names.find((name) => visualCppFolder.test(name));
    if (runtime) {
      return join(libraries, runtime);
    }
  }
  throw new Error(`No Visual C++ runtime for ${arch} in ${redist}`);
};

const downloadVulkanLoader = async (
  arch: NodeJS.Architecture,
  cacheDirectory: string
) => {
  const loader = vulkanLoaders.find((candidate) => candidate.arch === arch);
  if (!loader) {
    throw new Error(`No Vulkan loader for ${arch}`);
  }
  const path = join(cacheDirectory, `vulkan-${vulkanVersion}-${arch}.zip`);
  await downloadArchive({ path, sha256: loader.sha256, url: loader.url });
  const extracted = join(cacheDirectory, "vulkan-loader");
  await extractArchive(path, extracted);
  return loader.files.map((file) => join(extracted, loader.folder, file));
};

interface WindowsLibraries {
  besideEcho: string;
  besideServer: string;
  visualCpp: string;
  vulkanFiles: readonly string[];
}

// Windows looks beside each program before System32, where a clean PC lacks these and an old one is too old.
export const placeWindowsLibraries = async ({
  besideEcho,
  besideServer,
  visualCpp,
  vulkanFiles,
}: WindowsLibraries) => {
  await rm(besideEcho, { force: true, recursive: true });
  await mkdir(besideEcho, { recursive: true });
  await cp(visualCpp, besideEcho, { recursive: true });
  await cp(visualCpp, besideServer, { recursive: true });
  for (const file of vulkanFiles) {
    await cp(file, join(besideEcho, basename(file)));
  }
};

export const prepareWindowsLibraries = async (options: {
  arch: NodeJS.Architecture;
  cacheDirectory: string;
  serverDirectory: string;
}) =>
  placeWindowsLibraries({
    // tauri.windows.conf.json installs this folder beside echo-app.exe.
    besideEcho: join(options.cacheDirectory, "windows-libraries"),
    besideServer: options.serverDirectory,
    visualCpp: await findVisualCppRuntime(
      await findVisualCppRedist(),
      options.arch
    ),
    vulkanFiles: await downloadVulkanLoader(
      options.arch,
      options.cacheDirectory
    ),
  });
