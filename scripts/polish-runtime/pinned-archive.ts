import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { promisify } from "node:util";

export interface PinnedArchive {
  path: string;
  sha256: string;
  url: string;
}

export const execFileAsync = promisify(execFile);

export const sha256 = async (path: string) => {
  const bytes = await readFile(path);
  return createHash("sha256").update(bytes).digest("hex");
};

export const pathExists = async (path: string) =>
  stat(path)
    .then(() => true)
    .catch(() => false);

export const downloadArchive = async (archive: PinnedArchive) => {
  if (
    (await pathExists(archive.path)) &&
    (await sha256(archive.path)) === archive.sha256
  ) {
    return;
  }
  const name = basename(archive.path);
  const response = await fetch(archive.url);
  if (!response.ok) {
    throw new Error(`Failed to download ${name}: HTTP ${response.status}`);
  }
  await mkdir(dirname(archive.path), { recursive: true });
  await writeFile(archive.path, Buffer.from(await response.arrayBuffer()));
  const actualHash = await sha256(archive.path);
  if (actualHash !== archive.sha256) {
    await rm(archive.path, { force: true });
    throw new Error(`Checksum mismatch for ${name}: ${actualHash}`);
  }
};

export const extractArchive = async (archivePath: string, folder: string) => {
  await rm(folder, { force: true, recursive: true });
  await mkdir(folder, { recursive: true });
  await execFileAsync("tar", ["-xf", archivePath, "-C", folder]);
};
