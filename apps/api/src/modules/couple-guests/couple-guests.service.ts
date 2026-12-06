import { randomUUID } from "node:crypto";
import { generateInviteCode } from "../../utils/invite-code.js";
import { CoupleGuestsModel } from "./couple-guests.model.js";

export interface CreateGuestInput {
  name: string;
  telegram?: string;
  phone?: string;
  status?: string;
  plus_one?: boolean;
  plus_one_name?: string;
  group?: string;
  notes?: string;
  relationship?: string;
  contact_method?: "phone" | "telegram" | "facebook" | "other";
  facebook?: string;
  invitation_method?: "personal" | "online";
  invitation_sent?: boolean;
  people_invited?: number;
  expected_guests?: number;
  gift_status?: "none" | "reported" | "received";
  gift_type?: "cash" | "gift" | "other";
  gift_amount?: number;
  gift_currency?: "USD" | "KHR";
  gift_received_date?: string;
  gift_note?: string;
}

export type UpdateGuestInput = Partial<CreateGuestInput> & {
  invited_date?: string;
  confirmed_date?: string;
};

export const CoupleGuestsService = {
  list(actorSheetId: string) {
    return CoupleGuestsModel.findMany(actorSheetId);
  },

  create(actorSheetId: string, input: CreateGuestInput) {
    return CoupleGuestsModel.create(actorSheetId, {
      guest_id: randomUUID(),
      ...input,
    });
  },

  async update(actorSheetId: string, guestId: string, input: UpdateGuestInput) {
    const data: Record<string, unknown> = { ...input };
    // Marking a gift received stamps the date once; clearing the gift clears the amount
    // so totals can't drift from what the list shows.
    if (input.gift_status === "received" && !input.gift_received_date) {
      const existing = await CoupleGuestsModel.findById(actorSheetId, guestId);
      if (!existing?.gift_received_date) data.gift_received_date = new Date().toISOString();
    }
    if (input.gift_status === "none") {
      data.gift_amount = 0;
      data.gift_type = undefined;
      data.gift_currency = undefined;
      data.gift_received_date = undefined;
    }
    await CoupleGuestsModel.update(actorSheetId, guestId, data);
    return CoupleGuestsModel.findById(actorSheetId, guestId);
  },

  /** The guest's invitation code; made and stored on first use, the same one afterwards. null = no such guest. */
  async ensureInviteCode(actorSheetId: string, guestId: string): Promise<string | null> {
    const guest = await CoupleGuestsModel.findById(actorSheetId, guestId);
    if (!guest) return null;
    if (typeof guest.invite_code === "string" && guest.invite_code) return guest.invite_code;
    let code = generateInviteCode();
    // 49 bits make a clash practically impossible; the check keeps one from ever identifying two guests.
    while (await CoupleGuestsModel.findByInviteCode(actorSheetId, code)) code = generateInviteCode();
    await CoupleGuestsModel.update(actorSheetId, guestId, { invite_code: code });
    return code;
  },

  delete(actorSheetId: string, guestId: string) {
    return CoupleGuestsModel.delete(actorSheetId, guestId);
  },
};
