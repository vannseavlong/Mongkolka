import { parseDateValue } from "@mongkolka/ui/date-picker";

/** A calendar day ("2027-01-07"), without a timezone shift. */
export const formatDay = (value: string | null) =>
  parseDateValue(value)?.toLocaleDateString(undefined, { dateStyle: "medium" }) ?? "—";

export const formatMoment = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
