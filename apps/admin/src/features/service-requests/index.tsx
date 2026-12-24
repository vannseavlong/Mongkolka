"use client";

import { Main } from "@mongkolka/ui/layout/main";
import { PageHeader } from "@mongkolka/ui/layout/page-header";
import { RequestsTable } from "./components/requests-table";

export function ServiceRequests() {
  return (
    <>
      <PageHeader title="Custom requests" description="Couples asking for a custom design or their own domain." />
      <Main fluid>
        <RequestsTable />
      </Main>
    </>
  );
}
