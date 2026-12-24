/** Who is looking at the page. The API enforces this; here it only decides whether to show the buttons. */
export type Access = "checking" | "partner" | "collaborator" | "assisting";

interface MemberLike {
  user_id: string;
  member_role: string;
}

/**
 * `members` is null until it has loaded. When it cannot be loaded, or this person is not in it, the buttons show and
 * the API's own answer decides: a partner must not be locked out by a failed lookup.
 */
export function accessOf(input: { assisting: boolean; userId: string | null; members: MemberLike[] | null; membersFailed: boolean }): Access {
  if (input.assisting) return "assisting";
  if (!input.members) return input.membersFailed ? "partner" : "checking";
  return input.members.find((m) => m.user_id === input.userId)?.member_role === "collaborator" ? "collaborator" : "partner";
}
