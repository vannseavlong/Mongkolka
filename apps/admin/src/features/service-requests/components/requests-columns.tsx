import { type ColumnDef } from "@tanstack/react-table";
import { DataTableColumnHeader } from "@mongkolka/ui/data-table";
import type { ServiceRequest } from "../data/schema";
import { formatMoney, KIND_LABEL } from "../lib/request-rules";
import { formatDay, formatMoment } from "./format-date";
import { OpenRequestButton } from "./open-request-button";
import { StatusBadge } from "./status-badge";

export const requestsColumns: ColumnDef<ServiceRequest>[] = [
  {
    accessorKey: "coupleName",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Couple" />,
    cell: ({ row }) => <OpenRequestButton request={row.original} />,
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    accessorKey: "summary",
    header: "Request",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="w-max max-w-xs min-w-48">
        <p>{KIND_LABEL[row.original.kind]}</p>
        <p className="line-clamp-2 whitespace-normal text-muted-foreground [overflow-wrap:anywhere]">{row.original.summary}</p>
      </div>
    ),
  },
  {
    id: "price",
    accessorFn: (request) => request.quote?.amount,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Price" />,
    cell: ({ row }) => formatMoney(row.original.quote?.amount ?? null),
    sortUndefined: "last",
  },
  {
    accessorKey: "neededBy",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Needed by" />,
    cell: ({ row }) => formatDay(row.original.neededBy),
  },
  {
    accessorKey: "requestedAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Asked" />,
    cell: ({ row }) => formatMoment(row.original.requestedAt),
  },
];
