const COPY_SUFFIX = / copy(?: \d+)?$/;

export const copyName = (name: string, taken: readonly string[]) => {
  const first = `${name.replace(COPY_SUFFIX, "")} copy`;
  let candidate = first;
  for (let count = 2; taken.includes(candidate); count += 1) {
    candidate = `${first} ${count}`;
  }
  return candidate;
};
