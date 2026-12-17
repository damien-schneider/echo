const HOME_FOLDER = /^\/(?:Users|home)\/[^/]+(?=\/|$)/;

/** "/Users/ada/Library/…" → "~/Library/…", the way Finder and shells show it. */
export const abbreviateHomePath = (path: string) =>
  path.replace(HOME_FOLDER, "~");

/** Joins a folder name onto a path with the separator that path already uses. */
export const childPath = (parent: string, name: string) => {
  const separator = parent.includes("\\") ? "\\" : "/";
  const trimmed = parent.endsWith(separator) ? parent.slice(0, -1) : parent;
  return `${trimmed}${separator}${name}`;
};
