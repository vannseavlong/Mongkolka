/** Thrown by the token store when a couple has no usable Drive connection. */
export class DriveNotConnectedError extends Error {
  constructor(coupleId: string) {
    super(`Couple ${coupleId} has no active Drive connection`);
    this.name = "DriveNotConnectedError";
  }
}

function field(err: unknown, name: string): unknown {
  return err && typeof err === "object" ? (err as Record<string, unknown>)[name] : undefined;
}

/**
 * True when Google says the couple's grant is gone (revoked access, expired or removed refresh
 * token, or one issued to an earlier OAuth client). `invalid_client` is not that: it means our own Google settings are
 * wrong, and reconnecting would not help. lsdb does not type these errors, so match what googleapis surfaces.
 */
export function isRevokedGrant(err: unknown): boolean {
  if (err instanceof DriveNotConnectedError) return true;
  const response = field(err, "response") as { data?: { error?: unknown } } | undefined;
  const text = [field(err, "message"), response?.data?.error].filter((v) => typeof v === "string").join(" ");
  return /invalid_grant|unauthorized_client|Token has been expired or revoked/i.test(text);
}

/**
 * True when Google will not let this app add files to a folder: one it can see but did not create (for example one
 * made under an earlier OAuth client), or one that is gone. A full Drive or a rate limit is not that.
 */
export function isFolderRefused(err: unknown): boolean {
  if (isNotFound(err)) return true;
  const errors = field(field(field(field(err, "response"), "data"), "error"), "errors");
  const reasons = Array.isArray(errors) ? errors.map((e) => field(e, "reason")) : [];
  return reasons.some((r) => r === "appNotAuthorizedToFile" || r === "insufficientFilePermissions" || r === "insufficientParentPermissions");
}

/** True when the Drive file is simply not there (deleted by the couple, or never ours). */
export function isNotFound(err: unknown): boolean {
  return field(err, "code") === 404 || field(err, "status") === 404;
}
