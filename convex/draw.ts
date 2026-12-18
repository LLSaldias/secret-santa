import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { ensureMe, getMe, getMembership, photoUrl, requireMember } from "./lib/auth";
import { drawCycle, MAX_PARTICIPANTS, MIN_PARTICIPANTS } from "./lib/draw";

// SECURITY: every read of `assignments` in this file is by_group_giver with the
// authenticated user's own seat as giver. There is no query that returns someone else's.
async function myRow(ctx: QueryCtx | MutationCtx, groupId: Id<"groups">, me: Id<"users">) {
  const seat = await getMembership(ctx, groupId, me);
  if (!seat) return null;
  return await ctx.db
    .query("assignments")
    .withIndex("by_group_giver", (q) => q.eq("groupId", groupId).eq("giverId", seat._id))
    .unique();
}

/**
 * Any member can trigger the draw: the first spin of the roulette closes the
 * group and assigns everyone at once. Idempotent: if it already happened
 * (e.g. two people spun at the same time), it's a no-op.
 */
export const run = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await ensureMe(ctx);
    const { group } = await requireMember(ctx, groupId, me);
    if (group.status !== "open") return;

    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    const exclusions = await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();

    const res = drawCycle(
      memberships.map((m) => m._id),
      exclusions.map((e) => [e.a, e.b] as [Id<"memberships">, Id<"memberships">]),
    );
    if (!res.ok) {
      throw new ConvexError(
        res.reason === "too_few"
          ? `Hacen falta al menos ${MIN_PARTICIPANTS} personas para sortear.`
          : res.reason === "too_many"
            ? `El máximo es ${MAX_PARTICIPANTS} personas.`
            : "Con estas exclusiones no hay forma de sortear: sacá alguna.",
      );
    }
    for (const { giver, receiver } of res.assignments) {
      await ctx.db.insert("assignments", { groupId, giverId: giver, receiverId: receiver });
    }
    await ctx.db.patch(groupId, { status: "drawn", drawnAt: Date.now() });
  },
});

/**
 * Replaces the whole draw in the current transaction: new pairs (avoiding the
 * old ones when possible), old chats gone, everyone spins again. Throws, and so
 * rolls back the caller's mutation, when the exclusions leave no valid draw.
 * Callers must check the organizer first. Returns nothing about assignments.
 */
export async function redraw(ctx: MutationCtx, groupId: Id<"groups">) {
  const old = await ctx.db
    .query("assignments")
    .withIndex("by_group", (q) => q.eq("groupId", groupId))
    .collect();
  const seats = await ctx.db
    .query("memberships")
    .withIndex("by_group", (q) => q.eq("groupId", groupId))
    .collect();
  const exclusions = (
    await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect()
  ).map((e) => [e.a, e.b] as [Id<"memberships">, Id<"memberships">]);
  const ids = seats.map((m) => m._id);
  const previous = old.map((a) => [a.giverId, a.receiverId] as [Id<"memberships">, Id<"memberships">]);

  let res = drawCycle(ids, exclusions, undefined, previous);
  if (!res.ok) res = drawCycle(ids, exclusions);
  if (!res.ok) throw new ConvexError("Con estas exclusiones no hay forma de sortear: sacá alguna.");

  for (const a of old) {
    // The anonymous chat belongs to the old pair: it goes with it.
    const msgs = await ctx.db
      .query("messages")
      .withIndex("by_assignment", (q) => q.eq("assignmentId", a._id))
      .collect();
    for (const m of msgs) await ctx.db.delete(m._id);
    await ctx.db.delete(a._id);
  }
  for (const { giver, receiver } of res.assignments) {
    await ctx.db.insert("assignments", { groupId, giverId: giver, receiverId: receiver });
  }
  await ctx.db.patch(groupId, { drawnAt: Date.now() });
}

/**
 * Organizer only: throws away the current draw and makes a new one right away,
 * e.g. when someone told who they got. New pairs avoid the old ones when
 * possible. Everyone has to spin again.
 * SECURITY: reads the group's assignments only to delete them and to feed the
 * old pairs to the algorithm; nothing about them is returned.
 */
export const redo = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await ensureMe(ctx);
    const { group } = await requireMember(ctx, groupId, me);
    if (group.ownerId !== me._id) throw new ConvexError("Solo quien organiza puede rehacer el sorteo.");
    if (group.status !== "drawn") throw new ConvexError("Todavía no se sorteó.");

    await redraw(ctx, groupId);
  },
});

export const myAssignment = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const group = await ctx.db.get(groupId);
    if (!group || group.status !== "drawn") return null;
    const mySeat = await getMembership(ctx, groupId, me._id);
    if (!mySeat) return null;
    const row = await myRow(ctx, groupId, me._id);
    if (!row) return null;

    const receiverSeat = await ctx.db.get(row.receiverId);
    if (!receiverSeat) return null;
    const receiverUser = receiverSeat.userId ? await ctx.db.get(receiverSeat.userId) : null;
    const ideas = receiverSeat.userId
      ? await ctx.db
          .query("wishlistItems")
          .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", receiverSeat.userId!))
          .collect()
      : [];

    const exclusions = await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    const excluded = new Set(
      exclusions.flatMap((e) => (e.a === mySeat._id ? [e.b] : e.b === mySeat._id ? [e.a] : [])),
    );
    const seats = await ctx.db
      .query("memberships")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    const candidates = [];
    const excludedNames = [];
    for (const m of seats) {
      if (m._id === mySeat._id) continue;
      if (excluded.has(m._id) && m._id !== receiverSeat._id) excludedNames.push(m.name);
      else {
        const u = m.userId ? await ctx.db.get(m.userId) : null;
        candidates.push({ id: m._id, name: m.name, imageUrl: await photoUrl(ctx, u) });
      }
    }

    return {
      groupName: group.name,
      budget: group.budget,
      exchangeDate: group.exchangeDate,
      receiver: { id: receiverSeat._id, name: receiverSeat.name, imageUrl: await photoUrl(ctx, receiverUser) },
      receiverJoined: !!receiverSeat.userId,
      preferences: {
        categories: receiverSeat.categories,
        sizes: receiverSeat.sizes,
        avoid: receiverSeat.avoid,
      },
      ideas: ideas.map(({ _id, title, note, link, icon }) => ({ _id, title, note, link, icon })),
      surprise: !!receiverSeat.surprise,
      candidates,
      excludedNames,
      revealedAt: row.revealedAt,
      purchased: !!row.purchased,
      purchasedItemId: row.purchasedItemId,
    };
  },
});

export const markRevealed = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await ensureMe(ctx);
    const row = await myRow(ctx, groupId, me._id);
    if (!row) throw new ConvexError("Todavía no hay sorteo.");
    if (!row.revealedAt) await ctx.db.patch(row._id, { revealedAt: Date.now() });
  },
});

export const setPurchased = mutation({
  args: {
    groupId: v.id("groups"),
    purchased: v.boolean(),
    itemId: v.optional(v.id("wishlistItems")),
  },
  handler: async (ctx, { groupId, purchased, itemId }) => {
    const me = await ensureMe(ctx);
    const row = await myRow(ctx, groupId, me._id);
    if (!row) throw new ConvexError("Todavía no hay sorteo.");
    if (itemId) {
      const item = await ctx.db.get(itemId);
      const receiverSeat = await ctx.db.get(row.receiverId);
      if (!item || item.groupId !== groupId || !receiverSeat?.userId || item.userId !== receiverSeat.userId) {
        throw new ConvexError("Esa idea no es de tu amigo invisible.");
      }
    }
    await ctx.db.patch(row._id, { purchased, purchasedItemId: itemId });
  },
});
