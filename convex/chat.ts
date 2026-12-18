import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { ensureMe, getMe, getMembership } from "./lib/auth";

// Anonymous chat. Two threads per person:
//   "friend": with the person I give to (I'm the giver; they see me as "Tu amigo invisible").
//   "santa":  with whoever gives to me (I'm the receiver; I never learn who it is).
// SECURITY: each thread is found from the authenticated user's own seat, as giver
// (by_group_giver) or as receiver (by_group_receiver). Nothing returned here
// identifies the giver: no seat, user, name or assignment id.

const side = v.union(v.literal("friend"), v.literal("santa"));
type Side = "friend" | "santa";
const MAX_BODY = 500;
const MAX_MESSAGES = 300;

async function myThread(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<"groups">,
  userId: Id<"users">,
  s: Side,
) {
  const group = await ctx.db.get(groupId);
  if (!group || group.status !== "drawn") return null;
  const seat = await getMembership(ctx, groupId, userId);
  if (!seat) return null;
  const row =
    s === "friend"
      ? await ctx.db
          .query("assignments")
          .withIndex("by_group_giver", (q) =>
            q.eq("groupId", groupId).eq("giverId", seat._id),
          )
          .unique()
      : await ctx.db
          .query("assignments")
          .withIndex("by_group_receiver", (q) =>
            q.eq("groupId", groupId).eq("receiverId", seat._id),
          )
          .unique();
  // The giver can only talk once they discovered who it is.
  if (!row || (s === "friend" && !row.revealedAt)) return null;
  return row;
}

export const thread = query({
  args: { groupId: v.id("groups"), side },
  handler: async (ctx, { groupId, side: s }) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const row = await myThread(ctx, groupId, me._id, s);
    if (!row) return null;
    const iAmGiver = s === "friend";
    const receiver = iAmGiver ? await ctx.db.get(row.receiverId) : null;
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_assignment", (q) => q.eq("assignmentId", row._id))
      .collect();
    return {
      title: iAmGiver
        ? (receiver?.name ?? "Tu amigo invisible")
        : "Tu amigo invisible",
      messages: messages.map((m) => ({
        id: m._id,
        mine: m.fromGiver === iAmGiver,
        body: m.body,
        at: m._creationTime,
      })),
    };
  },
});

/** Unread counts for both threads (0 when a thread isn't available). */
export async function unreadCounts(
  ctx: QueryCtx,
  groupId: Id<"groups">,
  userId: Id<"users">,
) {
  const out = { friend: 0, santa: 0, friendAvailable: false };
  for (const s of ["friend", "santa"] as const) {
    const row = await myThread(ctx, groupId, userId, s);
    if (!row) continue;
    if (s === "friend") out.friendAvailable = true;
    const iAmGiver = s === "friend";
    const since = (iAmGiver ? row.giverReadAt : row.receiverReadAt) ?? 0;
    const msgs = await ctx.db
      .query("messages")
      .withIndex("by_assignment", (q) => q.eq("assignmentId", row._id))
      .collect();
    out[s] = msgs.filter(
      (m) => m.fromGiver !== iAmGiver && m._creationTime > since,
    ).length;
  }
  return out;
}

export const unread = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await getMe(ctx);
    if (!me) return { friend: 0, santa: 0, friendAvailable: false };
    return unreadCounts(ctx, groupId, me._id);
  },
});

export const send = mutation({
  args: { groupId: v.id("groups"), side, body: v.string() },
  handler: async (ctx, { groupId, side: s, body }) => {
    const me = await ensureMe(ctx);
    const row = await myThread(ctx, groupId, me._id, s);
    if (!row) throw new ConvexError("Este chat todavía no está disponible.");
    const text = body.trim();
    if (!text) throw new ConvexError("Escribí algo antes de mandar.");
    if (text.length > MAX_BODY)
      throw new ConvexError(
        `El mensaje puede tener hasta ${MAX_BODY} caracteres.`,
      );
    // ponytail: simple cap per thread instead of rate limiting; add a real limiter if abused.
    const count = (
      await ctx.db
        .query("messages")
        .withIndex("by_assignment", (q) => q.eq("assignmentId", row._id))
        .collect()
    ).length;
    if (count >= MAX_MESSAGES)
      throw new ConvexError("Este chat llegó al máximo de mensajes.");
    const fromGiver = s === "friend";
    await ctx.db.insert("messages", {
      assignmentId: row._id,
      fromGiver,
      body: text,
    });
    await ctx.db.patch(
      row._id,
      fromGiver ? { giverReadAt: Date.now() } : { receiverReadAt: Date.now() },
    );
  },
});

export const markRead = mutation({
  args: { groupId: v.id("groups"), side },
  handler: async (ctx, { groupId, side: s }) => {
    const me = await ensureMe(ctx);
    const row = await myThread(ctx, groupId, me._id, s);
    if (!row) return;
    await ctx.db.patch(
      row._id,
      s === "friend"
        ? { giverReadAt: Date.now() }
        : { receiverReadAt: Date.now() },
    );
  },
});
