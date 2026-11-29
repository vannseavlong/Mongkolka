import { KeyedLock } from "../../utils/keyed-lock.js";
import { checkDomain, normalizeDomain } from "../../utils/domain.js";

type Row = Record<string, unknown>;

export interface CoupleDomainStore {
  findById(coupleId: string): Promise<Row | null>;
  findByDomain(domain: string): Promise<Row | null>;
  setDomain(coupleId: string, domain: string | null): Promise<unknown>;
}

export type SetDomainError = "invalid_domain" | "reserved_domain" | "domain_taken" | "not_found";

export type SetDomainResult = { ok: true; couple: Row } | { ok: false; error: SetDomainError };

export function createCoupleDomain(store: CoupleDomainStore, log: (line: string) => void, rootDomain = "") {
  // One API instance: a single lock keeps two saves from both passing the "is it taken" check.
  const lock = new KeyedLock();

  /** `input` is the raw request value: a string to set, `null` to remove. */
  return function setDomain(adminId: string, coupleId: string, input: unknown): Promise<SetDomainResult> {
    return lock.run("custom_domain", async (): Promise<SetDomainResult> => {
      let domain: string | null = null;
      if (input !== null) {
        if (typeof input !== "string") return { ok: false, error: "invalid_domain" };
        domain = normalizeDomain(input);
        const check = checkDomain(domain, rootDomain);
        if (check !== "ok") return { ok: false, error: check };
      }

      const couple = await store.findById(coupleId);
      if (!couple) return { ok: false, error: "not_found" };

      const previous = (couple.custom_domain as string | null | undefined) || null;
      if (previous === domain) return { ok: true, couple };

      if (domain) {
        const owner = await store.findByDomain(domain);
        if (owner && owner.couple_id !== coupleId) return { ok: false, error: "domain_taken" };
      }

      await store.setDomain(coupleId, domain);
      log(`couple domain changed: admin=${adminId} couple=${coupleId} from=${previous ?? "-"} to=${domain ?? "-"}`);
      return { ok: true, couple: { ...couple, custom_domain: domain } };
    });
  };
}
