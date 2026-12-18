import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { suggestSeat } from "./lib/match";
import { unreadCounts } from "./chat";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  ensureMe,
  getMe,
  getMembership,
  photoUrl,
  requireOpen,
  requireOwner,
} from "./lib/auth";
import { MAX_PARTICIPANTS, MIN_PARTICIPANTS } from "./lib/draw";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L

function cleanName(name: string) {
  const n = name.trim();
  if (n.length < 1 || n.length > 60) {
    throw new ConvexError("El nombre del grupo tiene que tener entre 1 y 60 caracteres.");
  }
  return n;
}

function checkBudget(budget: number) {
  if (!Number.isInteger(budget) || budget <= 0 || budget > 100_000_000) {
    throw new ConvexError("El presupuesto tiene que ser un número entero mayor a 0.");
  }
}

function checkDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    throw new ConvexError("La fecha no es válida.");
  }
}

async function newInviteCode(ctx: MutationCtx) {
  for (;;) {
    const buf = new Uint32Array(8);
    crypto.getRandomValues(buf);
    const code = Array.from(buf, (x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join("");
    const taken = await ctx.db
      .query("groups")
      .withIndex("by_invite", (q) => q.eq("inviteCode", code))
      .first();
    if (!taken) return code;
  }
}

function cleanPerson(name: string) {
  const n = name.trim().replace(/\s+/g, " ");
  if (n.length < 1 || n.length > 40) {
    throw new ConvexError("Cada nombre tiene que tener entre 1 y 40 caracteres.");
  }
  return n;
}

/** Same name twice in a group makes "¿Quién sos?" ambiguous. */
function checkUnique(names: string[]) {
  const seen = new Set<string>();
  for (const n of names) {
    const k = n.toLocaleLowerCase("es");
    if (seen.has(k)) throw new ConvexError(`"${n}" está repetido: agregale el apellido o una inicial.`);
    seen.add(k);
  }
}

async function seatsOf(ctx: QueryCtx, groupId: Id<"groups">) {
  return await ctx.db
    .query("memberships")
    .withIndex("by_group", (q) => q.eq("groupId", groupId))
    .collect();
}

export const create = mutation({
  args: {
    name: v.string(),
    budget: v.number(),
    exchangeDate: v.string(),
    myName: v.string(),
    others: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await ensureMe(ctx);
    const name = cleanName(args.name);
    checkBudget(args.budget);
    checkDate(args.exchangeDate);
    const myName = cleanPerson(args.myName);
    const others = args.others.map(cleanPerson);
    const all = [myName, ...others];
    if (all.length < MIN_PARTICIPANTS) {
      throw new ConvexError(`Cargá al menos ${MIN_PARTICIPANTS} personas contándote a vos.`);
    }
    if (all.length > MAX_PARTICIPANTS) {
      throw new ConvexError(`El máximo es ${MAX_PARTICIPANTS} personas.`);
    }
    checkUnique(all);
    const inviteCode = await newInviteCode(ctx);
    const groupId = await ctx.db.insert("groups", {
      name,
      ownerId: me._id,
      budget: args.budget,
      exchangeDate: args.exchangeDate,
      inviteCode,
      status: "open",
    });
    await ctx.db.insert("memberships", { groupId, name: myName, userId: me._id, categories: [] });
    for (const n of others) await ctx.db.insert("memberships", { groupId, name: n, categories: [] });
    return { groupId, inviteCode };
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return [];
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    const groups = await Promise.all(
      memberships.map(async (m) => {
        const g = await ctx.db.get(m.groupId);
        if (!g) return null;
        // SECURITY: my own row only (giver = my seat).
        const mine = await ctx.db
          .query("assignments")
          .withIndex("by_group_giver", (q) => q.eq("groupId", g._id).eq("giverId", m._id))
          .unique();
        const unread = await unreadCounts(ctx, g._id, me._id);
        return {
          _id: g._id,
          name: g.name,
          status: g.status,
          budget: g.budget,
          exchangeDate: g.exchangeDate,
          isOwner: g.ownerId === me._id,
          revealed: !!mine?.revealedAt,
          unread: unread.friend + unread.santa,
        };
      }),
    );
    return groups.filter((g) => g !== null);
  },
});

/** Public (anyone with the link): group basics and the seat names, never users' data. */
export const byInvite = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const group = await ctx.db
      .query("groups")
      .withIndex("by_invite", (q) => q.eq("inviteCode", code.toUpperCase()))
      .unique();
    if (!group) return null;
    const me = await getMe(ctx);
    const seats = await seatsOf(ctx, group._id);
    const owner = seats.find((s) => s.userId === group.ownerId);
    return {
      _id: group._id,
      name: group.name,
      owner: owner?.name ?? "",
      budget: group.budget,
      exchangeDate: group.exchangeDate,
      seats: seats.map((s) => ({ id: s._id, name: s.name, claimed: !!s.userId })),
      isMember: !!me && seats.some((s) => s.userId === me._id),
      // Your own Google name against the free seats: a hint you still confirm.
      suggestedSeatId:
        me && !seats.some((s) => s.userId === me._id)
          ? suggestSeat(
              me.name,
              seats.filter((s) => !s.userId).map((s) => ({ id: s._id, name: s.name })),
            )
          : null,
    };
  },
});

/** "¿Quién sos?": the signed-in person takes a free seat. Works before or after the draw. */
export const claim = mutation({
  args: { code: v.string(), seatId: v.id("memberships") },
  handler: async (ctx, { code, seatId }) => {
    const me = await ensureMe(ctx);
    const group = await ctx.db
      .query("groups")
      .withIndex("by_invite", (q) => q.eq("inviteCode", code.toUpperCase()))
      .unique();
    if (!group) throw new ConvexError("Ese link de invitación no es válido.");
    if (await getMembership(ctx, group._id, me._id)) {
      throw new ConvexError("Ya estás en este grupo con otro nombre.");
    }
    const seat = await ctx.db.get(seatId);
    if (!seat || seat.groupId !== group._id) throw new ConvexError("Ese nombre no es de este grupo.");
    if (seat.userId) {
      throw new ConvexError(
        group.status === "open"
          ? `Alguien ya entró como ${seat.name}. Si sos vos, pedile a quien organiza que libere tu nombre.`
          : `Alguien ya entró como ${seat.name}.`,
      );
    }
    await ctx.db.patch(seat._id, { userId: me._id });
    return group._id;
  },
});

export const get = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const group = await ctx.db.get(groupId);
    if (!group || !(await getMembership(ctx, groupId, me._id))) return null;

    const seats = await seatsOf(ctx, groupId);
    // Only "revealed yes/no" per giver leaves this query, never a receiver.
    const assignments = await ctx.db
      .query("assignments")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    const revealed = new Set(assignments.filter((a) => a.revealedAt).map((a) => a.giverId));

    const members = await Promise.all(
      seats.map(async (m) => {
        const u = m.userId ? await ctx.db.get(m.userId) : null;
        const ideas = m.userId
          ? await ctx.db
              .query("wishlistItems")
              .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", m.userId!))
              .collect()
          : [];
        return {
          id: m._id,
          name: m.name,
          // The Google account in this seat, for the organizer to spot mix-ups.
          // Name only: never another person's email.
          accountName: group.ownerId === me._id ? u?.name : undefined,
          imageUrl: await photoUrl(ctx, u),
          hasOwnPhoto: !!u?.photoId,
          claimed: !!m.userId,
          ideaCount: ideas.length,
          revealed: revealed.has(m._id),
          isOwner: m.userId === group.ownerId,
          isMe: m.userId === me._id,
        };
      }),
    );
    const mine = seats.find((m) => m.userId === me._id)!;
    const meRow = members.find((m) => m.isMe)!;
    const myAssignment = assignments.find((a) => a.giverId === mine._id);
    return {
      _id: group._id,
      name: group.name,
      budget: group.budget,
      exchangeDate: group.exchangeDate,
      inviteCode: group.inviteCode,
      status: group.status,
      isOwner: group.ownerId === me._id,
      members,
      // Onboarding progress of the current user only.
      progress: {
        preferences: mine.categories.length > 0 || !!mine.sizes || !!mine.avoid,
        ideas: meRow.ideaCount,
        surprise: !!mine.surprise,
        revealed: meRow.revealed,
        purchased: !!myAssignment?.purchased,
      },
    };
  },
});

export const update = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.string(),
    budget: v.number(),
    exchangeDate: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await ensureMe(ctx);
    const { group } = await requireOwner(ctx, args.groupId, me);
    // Name and date can change any time; the budget is locked once drawn
    // (gifts may already be bought with it).
    if (group.status !== "open" && args.budget !== group.budget) {
      throw new ConvexError("El presupuesto no se puede cambiar después del sorteo.");
    }
    const name = cleanName(args.name);
    checkBudget(args.budget);
    checkDate(args.exchangeDate);
    await ctx.db.patch(group._id, { name, budget: args.budget, exchangeDate: args.exchangeDate });
  },
});

/** Organizer adds someone they forgot, before the draw. */
export const addMember = mutation({
  args: { groupId: v.id("groups"), name: v.string() },
  handler: async (ctx, args) => {
    const me = await ensureMe(ctx);
    const { group } = await requireOwner(ctx, args.groupId, me);
    requireOpen(group);
    const name = cleanPerson(args.name);
    const seats = await seatsOf(ctx, group._id);
    if (seats.length >= MAX_PARTICIPANTS) throw new ConvexError(`El máximo es ${MAX_PARTICIPANTS} personas.`);
    checkUnique([...seats.map((s) => s.name), name]);
    await ctx.db.insert("memberships", { groupId: group._id, name, categories: [] });
  },
});

export const removeMember = mutation({
  args: { groupId: v.id("groups"), memberId: v.id("memberships") },
  handler: async (ctx, { groupId, memberId }) => {
    const me = await ensureMe(ctx);
    const { group } = await requireOwner(ctx, groupId, me);
    requireOpen(group);
    const seat = await ctx.db.get(memberId);
    if (!seat || seat.groupId !== groupId) return;
    if (seat.userId === group.ownerId) {
      throw new ConvexError("No podés quitarte a vos si organizás el grupo.");
    }
    await ctx.db.delete(seat._id);
    if (seat.userId) {
      const items = await ctx.db
        .query("wishlistItems")
        .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", seat.userId!))
        .collect();
      for (const i of items) await ctx.db.delete(i._id);
    }
    const exclusions = await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    for (const e of exclusions) {
      if (e.a === seat._id || e.b === seat._id) await ctx.db.delete(e._id);
    }
  },
});

/** Organizer fixes a typo in a name. Allowed any time: names carry no secret. */
export const renameMember = mutation({
  args: { groupId: v.id("groups"), memberId: v.id("memberships"), name: v.string() },
  handler: async (ctx, { groupId, memberId, name: raw }) => {
    const me = await ensureMe(ctx);
    await requireOwner(ctx, groupId, me);
    const seat = await ctx.db.get(memberId);
    if (!seat || seat.groupId !== groupId) throw new ConvexError("Esa persona no es de este grupo.");
    const name = cleanPerson(raw);
    const others = (await seatsOf(ctx, groupId)).filter((s) => s._id !== memberId);
    checkUnique([...others.map((s) => s.name), name]);
    await ctx.db.patch(memberId, { name });
  },
});

/**
 * Organizer frees a name someone took by mistake, so the right person can pick it.
 * Only before the draw: afterwards, freeing a seat would let someone else read
 * that seat's assignment.
 */
/**
 * Fixing who is who stays possible after the draw as long as the seats involved
 * haven't spun: nobody has seen a result for them. Once someone has, the
 * organizer redoes the draw first (that clears every reveal).
 */
async function requireNotRevealed(
  ctx: MutationCtx,
  group: Doc<"groups">,
  seatIds: Id<"memberships">[],
) {
  if (group.status === "open") return;
  for (const giverId of seatIds) {
    const row = await ctx.db
      .query("assignments")
      .withIndex("by_group_giver", (q) => q.eq("groupId", group._id).eq("giverId", giverId))
      .unique();
    if (row?.revealedAt) {
      throw new ConvexError(
        "Esa persona ya giró la ruleta. Rehacé el sorteo y después corregí su nombre.",
      );
    }
  }
}

const EMPTY_SEAT = {
  userId: undefined,
  categories: [],
  sizes: undefined,
  avoid: undefined,
  surprise: undefined,
};

/** Organizer frees a name someone took by mistake (their ideas go with it). */
export const releaseMember = mutation({
  args: { groupId: v.id("groups"), memberId: v.id("memberships") },
  handler: async (ctx, { groupId, memberId }) => {
    const me = await ensureMe(ctx);
    const { group } = await requireOwner(ctx, groupId, me);
    const seat = await ctx.db.get(memberId);
    if (!seat || seat.groupId !== groupId || !seat.userId) return;
    if (seat.userId === group.ownerId) throw new ConvexError("Ese nombre es el tuyo.");
    await requireNotRevealed(ctx, group, [seat._id]);
    const items = await ctx.db
      .query("wishlistItems")
      .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", seat.userId!))
      .collect();
    for (const i of items) await ctx.db.delete(i._id);
    await ctx.db.patch(memberId, EMPTY_SEAT);
  },
});

/** Organizer moves an account to the right (free) name, keeping its ideas and tastes. */
export const moveMember = mutation({
  args: {
    groupId: v.id("groups"),
    memberId: v.id("memberships"),
    toSeatId: v.id("memberships"),
  },
  handler: async (ctx, { groupId, memberId, toSeatId }) => {
    const me = await ensureMe(ctx);
    const { group } = await requireOwner(ctx, groupId, me);
    const from = await ctx.db.get(memberId);
    const to = await ctx.db.get(toSeatId);
    if (!from || from.groupId !== groupId || !from.userId) {
      throw new ConvexError("Ese nombre no tiene a nadie adentro.");
    }
    if (!to || to.groupId !== groupId) throw new ConvexError("Ese nombre no es de este grupo.");
    if (to.userId) throw new ConvexError("Ese nombre ya lo eligió otra persona.");
    if (from.userId === group.ownerId) throw new ConvexError("Ese nombre es el tuyo.");
    await requireNotRevealed(ctx, group, [from._id, to._id]);
    // ponytail: anonymous chat messages stay with the seat, not the person; a
    // mix-up fixed before anyone spun rarely has any.
    await ctx.db.patch(to._id, {
      userId: from.userId,
      categories: from.categories,
      sizes: from.sizes,
      avoid: from.avoid,
      surprise: from.surprise,
    });
    await ctx.db.patch(from._id, EMPTY_SEAT);
  },
});

/** Organizer deletes the whole group and everything in it. */
export const remove = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await ensureMe(ctx);
    await requireOwner(ctx, groupId, me);
    const assignments = await ctx.db
      .query("assignments")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    for (const a of assignments) {
      const msgs = await ctx.db
        .query("messages")
        .withIndex("by_assignment", (q) => q.eq("assignmentId", a._id))
        .collect();
      for (const m of msgs) await ctx.db.delete(m._id);
      await ctx.db.delete(a._id);
    }
    const items = await ctx.db
      .query("wishlistItems")
      .withIndex("by_group_user", (q) => q.eq("groupId", groupId))
      .collect();
    for (const i of items) await ctx.db.delete(i._id);
    const exclusions = await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    for (const e of exclusions) await ctx.db.delete(e._id);
    for (const m of await seatsOf(ctx, groupId)) await ctx.db.delete(m._id);
    await ctx.db.delete(groupId);
  },
});
