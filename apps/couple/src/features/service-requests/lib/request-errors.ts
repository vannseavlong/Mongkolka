/** Plain words for what went wrong. Takes the parts of an API failure, so it can be tested without one. */
export interface Failure {
  /** null when the server could not be reached. */
  status: number | null;
  code?: string;
  message?: string;
}

export type ActionKind = "create" | "accept" | "decline";

export const isNotReady = (f: Failure) => f.status === 503 && f.code === "not_ready";

export function actionMessage(kind: ActionKind, f: Failure): string {
  if (f.code === "quote_changed") return "Mongkolka updated this quote after you opened it, so it was not accepted. The new quote is shown here. Please read it before you decide.";
  if (f.code === "quote_expired")
    return "The quote was not accepted, because its last day has passed.";
  if (isNotReady(f)) return "This service is not open yet. Nothing was sent.";
  switch (f.status) {
    case null:
      return "Could not reach Mongkolka. Check your internet connection and try again.";
    case 403:
      return "Only the person who created this wedding account can do this. You can still read everything here.";
    case 404:
      return "We could not find this request any more. The list below is up to date.";
    case 409:
      return kind === "create" ? (f.message ?? "You have several open requests. Please wait for our answer first.") : "This request changed after you opened it. The latest version is shown here.";
    case 429:
      return f.message ?? "You have sent several requests today. Please try again tomorrow.";
    case 400:
      return f.message ?? "Something in the form is not right. Please check it and try again.";
    default:
      return "Something went wrong on our side. Please try again in a moment.";
  }
}
