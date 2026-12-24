import type { DriveConnection } from "../data/drive-api";

/** True when the server saves photos only in the couple's Drive and there is no working connection. */
export function needsDrive(connection: Pick<DriveConnection, "available" | "state"> | null): boolean {
  return !!connection?.available && connection.state !== "active";
}
