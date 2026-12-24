import { env } from "../../config/env.js";
import { ServiceRequestsModel } from "./service-requests.model.js";
import { createServiceRequestsService } from "./service-requests.service.js";

export const ServiceRequestsService = createServiceRequestsService(ServiceRequestsModel, { rootDomain: env.ROOT_DOMAIN });
