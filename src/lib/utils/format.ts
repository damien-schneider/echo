// The backend counts decimal megabytes (1 MB = 10^6 bytes); every size here does too.
const BYTES_PER_MEGABYTE = 1_000_000;
const MEGABYTES_PER_GIGABYTE = 1000;

interface SizeUnit {
  divisor: number;
  fractionDigits: number;
  name: "GB" | "MB";
}

const unitFor = (sizeMb: number): SizeUnit => {
  if (sizeMb >= MEGABYTES_PER_GIGABYTE) {
    const sizeGb = sizeMb / MEGABYTES_PER_GIGABYTE;
    return {
      divisor: MEGABYTES_PER_GIGABYTE,
      fractionDigits: sizeGb >= 10 ? 0 : 1,
      name: "GB",
    };
  }
  return { divisor: 1, fractionDigits: sizeMb >= 100 ? 0 : 1, name: "MB" };
};

const formatIn = (sizeMb: number, unit: SizeUnit) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: unit.fractionDigits,
    minimumFractionDigits: unit.fractionDigits,
  }).format(sizeMb / unit.divisor);

const FIGURE_SPACE = "\u2007";

const isKnownSize = (sizeMb: number | null | undefined): sizeMb is number =>
  typeof sizeMb === "number" && Number.isFinite(sizeMb) && sizeMb > 0;

export const megabytesFromBytes = (bytes: number) => bytes / BYTES_PER_MEGABYTE;

export const formatModelSize = (sizeMb: number | null | undefined): string => {
  if (!isKnownSize(sizeMb)) {
    return "Unknown size";
  }
  const unit = unitFor(sizeMb);
  return `${formatIn(sizeMb, unit)} ${unit.name}`;
};

/** "356 / 574 MB" in a mono spec, "356 of 574 MB" in a sentence: both sides in the total's unit. */
export const formatDownloadProgress = (
  doneMb: number,
  totalMb: number,
  style: "sentence" | "spec" = "spec"
) => {
  if (!isKnownSize(totalMb)) {
    return formatModelSize(doneMb);
  }
  const unit = unitFor(totalMb);
  const done = formatIn(Math.min(Math.max(doneMb, 0), totalMb), unit);
  const total = formatIn(totalMb, unit);
  if (style === "sentence") {
    return `${done} of ${total} ${unit.name}`;
  }
  // Figure spaces hold the total's width, so the spec doesn't shift as it counts up.
  return `${done.padStart(total.length, FIGURE_SPACE)} / ${total} ${unit.name}`;
};
