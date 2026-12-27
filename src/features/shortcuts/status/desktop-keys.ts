const GTK_ACCELERATOR = /(?:<\w+>)+\w+/;
const GNOME_VERB = /^Press /;

/** GNOME says "Press <Control><Shift>space" and KDE "Ctrl+Shift+Space"; both come out as a binding. */
export const desktopKeys = (trigger: string) =>
  (GTK_ACCELERATOR.exec(trigger)?.[0] ?? trigger)
    .replace(GNOME_VERB, "")
    .replace("<Primary>", "<Control>")
    .replaceAll("<", "")
    .replaceAll(">", "+")
    .replaceAll("_", " ")
    .trim();
