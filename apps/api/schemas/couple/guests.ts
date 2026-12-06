import { defineTable, string, boolean, date, number } from 'longcelot-sheet-db';

export default defineTable({
  name: 'guests',
  actor: 'couple',
  timestamps: true,
  columns: {
    guest_id: string().required().unique(),
    name: string().required(),
    telegram: string(),
    phone: string(),
    status: string()
      .enum(['not-invited', 'invited-in-person', 'confirmed', 'declined', 'maybe', 'no-response'])
      .default('not-invited'),
    plus_one: boolean().default(false),
    plus_one_name: string(),
    invited_date: date(),
    confirmed_date: date(),
    group: string().enum(['family', 'friends', 'colleagues', 'neighbors', 'other']),
    notes: string(),
    // Random code that stands for this guest in the invitation link (`?g=`), so the link stays short
    // whatever the name. Created the first time the couple copies the link.
    invite_code: string(),
    // From the couple's own guest tracker: who they are to the couple, how they are reached and invited,
    // and how many people the invitation covers.
    relationship: string(),
    contact_method: string().enum(['phone', 'telegram', 'facebook', 'other']),
    facebook: string(),
    invitation_method: string().enum(['personal', 'online']),
    invitation_sent: boolean().default(false),
    people_invited: number().default(0),
    expected_guests: number().default(1),
    // Wedding gifts (cash is the norm at Cambodian weddings). `reported` = the guest said
    // so from the website and the couple hasn't confirmed it yet.
    gift_status: string().enum(['none', 'reported', 'received']).default('none'),
    gift_type: string().enum(['cash', 'gift', 'other']),
    gift_amount: number().default(0),
    gift_currency: string().enum(['USD', 'KHR']),
    gift_received_date: date(),
    gift_note: string(),
  },
});
