const TABLE = "service_requests";

/** The table has not been created in the admin sheet yet (`lsdb sync` runs separately from the API deploy). */
export class TableNotReadyError extends Error {
  constructor() {
    super(`${TABLE} is not in the admin sheet yet`);
    this.name = "TableNotReadyError";
  }
}

/**
 * Google answers 400 "Unable to parse range: service_requests!A:ZZ" for a tab that does not exist. Any other Google
 * error is rethrown without its `config`, which holds the row being written: the app's error handler logs the whole
 * error, and request text and amounts must never reach the logs.
 */
export async function guardTable<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/unable to parse range/i.test(message) && message.includes(TABLE)) throw new TableNotReadyError();
    if (err && typeof err === "object" && ("config" in err || "response" in err)) {
      // Without Google's own status: the app would send a 403 or 429 on, and the couple would read it as theirs.
      const { status, code } = err as { status?: unknown; code?: unknown };
      throw new Error(`${TABLE}: Google ${String(status ?? code ?? "error")}: ${message}`);
    }
    throw err;
  }
}
