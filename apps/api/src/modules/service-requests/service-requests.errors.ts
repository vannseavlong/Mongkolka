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
      const { status, code } = err as { status?: unknown; code?: unknown };
      const upstream = [status, code].map(Number).find(Number.isInteger);
      throw Object.assign(new Error(`${TABLE}: ${message}`), upstream === undefined ? {} : { status: upstream });
    }
    throw err;
  }
}
