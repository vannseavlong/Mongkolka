import { adminContext } from "../../config/database.js";
import type { ServiceRequestRow } from "./service-requests.core.js";
import { guardTable } from "./service-requests.errors.js";

const table = () => adminContext().table("service_requests");

/** All data-layer calls for service requests live here. */
export const ServiceRequestsModel = {
  listByCouple(coupleId: string) {
    return guardTable(async () => (await table().findMany({ where: { couple_id: coupleId } })) as unknown as ServiceRequestRow[]);
  },

  list(status?: string) {
    return guardTable(async () => (await table().findMany(status ? { where: { status } } : undefined)) as unknown as ServiceRequestRow[]);
  },

  findById(requestId: string) {
    return guardTable(async () => (await table().findOne({ where: { request_id: requestId } })) as unknown as ServiceRequestRow | null);
  },

  create(row: Record<string, unknown>) {
    return guardTable(() => table().create(row));
  },

  /** lsdb rewrites the whole row, so callers must hold the request's lock. A null value clears its cell. */
  update(requestId: string, data: Record<string, unknown>) {
    return guardTable(() => table().update({ where: { request_id: requestId }, data }));
  },

  findCouple(coupleId: string) {
    return adminContext().table("couples").findOne({ where: { couple_id: coupleId } });
  },

  async listCouples() {
    return adminContext().table("couples").findMany();
  },
};
