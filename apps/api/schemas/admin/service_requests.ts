import { defineTable, string, number, date, json } from 'longcelot-sheet-db';

// A couple's request for custom paid work (design or domain), from intake to delivery. Quotes are price offers and
// money is only recorded, never charged. Rules live in modules/service-requests/service-requests.core.ts.
export default defineTable({
  name: 'service_requests',
  actor: 'admin',
  timestamps: true,
  columns: {
    request_id: string().required().unique(),
    couple_id: string().required().ref('couples.couple_id'),
    requested_by: string().required().ref('users.user_id'),
    kind: string().enum(['design', 'domain']).required(),
    summary: string().required(),
    reference_links: json(),
    desired_domain: string(),
    needed_by: date(),
    status: string()
      .enum(['received', 'reviewing', 'quoted', 'accepted', 'in_progress', 'delivered', 'closed', 'declined'])
      .default('received'),
    requested_at: date().required(),
    // Money is USD, two decimals.
    quote_amount: number(),
    quote_annual_cost: number(),
    quote_scope: string(),
    quote_timeline: string(),
    quote_revisions: number(),
    quote_exclusions: string(),
    quote_valid_until: date(),
    quoted_at: date(),
    decided_at: date(),
    closed_reason: string(),
    closed_by: string().enum(['couple', 'admin']),
    // Internal: never returned to the couple.
    admin_note: string(),
    hours_spent: number(),
    direct_cost: number(),
    amount_collected: number(),
  },
});
