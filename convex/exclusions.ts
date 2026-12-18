import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ensureMe, getMe, requireOwner } from "./lib/auth";

export const list = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await getMe(ctx);
    const group = await ctx.db.get(groupId);
    if (!me || !group || group.ownerId !== me._id) return [];
    const rows = await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    return await Promise.all(
      rows.map(async (e) => ({
        _id: e._id,
        a: (await ctx.db.get(e.a))?.name ?? "",
        b: (await ctx.db.get(e.b))?.name ?? "",
      })),
    );
  },
});

export const add = mutation({
  args: { groupId: v.id("groups"), a: v.id("memberships"), b: v.id("memberships") },
  handler: async (ctx, { groupId, a, b }) => {
    const me = await ensureMe(ctx);
    await requireOwner(ctx, groupId, me);
    if (a === b) throw new ConvexError("Elegí dos personas distintas.");
    const [sa, sb] = [await ctx.db.get(a), await ctx.db.get(b)];
    if (sa?.groupId !== groupId || sb?.groupId !== groupId) {
      throw new ConvexError("Las dos personas tienen que ser parte del grupo.");
    }
    const rows = await ctx.db
      .query("exclusions")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();
    if (rows.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return;
    // After the draw this only applies to the next draw (a redo). Whether the
    // current pairs break it is never checked here: that would tell the
    // organizer who gives to whom.
    await ctx.db.insert("exclusions", { groupId, a, b });
  },
});

export const remove = mutation({
  args: { exclusionId: v.id("exclusions") },
  handler: async (ctx, { exclusionId }) => {
    const me = await ensureMe(ctx);
    const exclusion = await ctx.db.get(exclusionId);
    if (!exclusion) return;
    await requireOwner(ctx, exclusion.groupId, me);
    await ctx.db.delete(exclusionId);
  },
});
