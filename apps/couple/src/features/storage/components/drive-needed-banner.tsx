"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@mongkolka/ui/alert";
import { useIsAssisting } from "@/features/assist/lib/use-assist-session";
import { needsDrive } from "../lib/needs-drive";
import { useDriveConnection } from "../lib/use-drive-connection";

/** Shows while photos cannot be uploaded because no Drive is connected; renders nothing while loading, on errors, or when fine. */
export function DriveNeededBanner({ guests = false }: { guests?: boolean }) {
  const { connection } = useDriveConnection();
  const assisting = useIsAssisting();
  if (!connection || !needsDrive(connection)) return null;
  const lost = connection.state === "needs_reconnect";
  return (
    <Alert className="mb-4">
      <AlertTriangle className="size-4" />
      <AlertTitle>{lost ? "Google Drive needs to be reconnected" : "Connect Google Drive to add photos"}</AlertTitle>
      <AlertDescription>
        <p>
          Photos are saved in your own Google Drive. {guests ? "Your guests cannot share photos" : "You cannot upload photos"} until it is
          connected.{" "}
          {assisting ? (
            "Only the couple can connect it."
          ) : (
            <Link href="/settings/storage" className="font-medium underline underline-offset-2">
              {lost ? "Reconnect now" : "Connect now"}
            </Link>
          )}
        </p>
      </AlertDescription>
    </Alert>
  );
}
