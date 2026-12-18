import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { isIdeaIcon } from "./lib/ideaIcons";
import { ensureMe, getMe, getMembership, requireMember } from "./lib/auth";

const MAX_IDEAS = 5;

const itemFields = {
  title: v.string(),
  note: v.optional(v.string()),
  price: v.number(),
  link: v.optional(v.string()),
  icon: v.optional(v.string()),
};

function cleanItem(
  item: { title: string; note?: string; price: number; link?: string; icon?: string },
  group: Doc<"groups">,
) {
  const title = item.title.trim();
  if (title.length < 1 || title.length > 80) {
    throw new ConvexError("La idea necesita un título de hasta 80 caracteres.");
  }
  if (!Number.isInteger(item.price) || item.price <= 0) {
    throw new ConvexError("El precio tiene que ser un número entero mayor a 0.");
  }
  if (item.price > group.budget) {
    throw new ConvexError(
      `Esa idea se pasa del presupuesto de $${group.budget.toLocaleString("es-AR")}.`,
    );
  }
  const note = item.note?.trim().slice(0, 200) || undefined;
  let link = item.link?.trim() || undefined;
  if (link) {
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      throw new ConvexError("El link no es válido.");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new ConvexError("El link tiene que empezar con http:// o https://.");
    }
    link = url.toString().slice(0, 500);
  }
  if (item.icon !== undefined && !isIdeaIcon(item.icon)) throw new ConvexError("Ese ícono no existe.");
  return { title, note, price: item.price, link, icon: item.icon };
}

export const mine = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const group = await ctx.db.get(groupId);
    const membership = group && (await getMembership(ctx, groupId, me._id));
    if (!group || !membership) return null;
    const items = await ctx.db
      .query("wishlistItems")
      .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", me._id))
      .collect();
    return {
      budget: group.budget,
      items,
      categories: membership.categories,
      sizes: membership.sizes ?? "",
      avoid: membership.avoid ?? "",
    };
  },
});

export const add = mutation({
  args: { groupId: v.id("groups"), ...itemFields },
  handler: async (ctx, { groupId, ...item }) => {
    const me = await ensureMe(ctx);
    const { group } = await requireMember(ctx, groupId, me);
    const existing = await ctx.db
      .query("wishlistItems")
      .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", me._id))
      .collect();
    if (existing.length >= MAX_IDEAS) {
      throw new ConvexError(`Podés cargar hasta ${MAX_IDEAS} ideas.`);
    }
    return await ctx.db.insert("wishlistItems", {
      groupId,
      userId: me._id,
      ...cleanItem(item, group),
    });
  },
});

export const update = mutation({
  args: { itemId: v.id("wishlistItems"), ...itemFields },
  handler: async (ctx, { itemId, ...item }) => {
    const me = await ensureMe(ctx);
    const existing = await ctx.db.get(itemId);
    if (!existing || existing.userId !== me._id) throw new ConvexError("Esa idea no existe.");
    const { group } = await requireMember(ctx, existing.groupId, me);
    await ctx.db.replace(itemId, {
      groupId: existing.groupId,
      userId: me._id,
      ...cleanItem(item, group),
    });
  },
});

export const remove = mutation({
  args: { itemId: v.id("wishlistItems") },
  handler: async (ctx, { itemId }) => {
    const me = await ensureMe(ctx);
    const existing = await ctx.db.get(itemId);
    if (!existing || existing.userId !== me._id) return;
    await ctx.db.delete(itemId);
  },
});

export const setPreferences = mutation({
  args: {
    groupId: v.id("groups"),
    categories: v.array(v.string()),
    sizes: v.string(),
    avoid: v.string(),
  },
  handler: async (ctx, { groupId, categories, sizes, avoid }) => {
    const me = await ensureMe(ctx);
    const { membership } = await requireMember(ctx, groupId, me);
    if (categories.length > 20 || categories.some((c) => c.length > 30)) {
      throw new ConvexError("Demasiadas categorías.");
    }
    await ctx.db.patch(membership._id, {
      categories,
      sizes: sizes.trim().slice(0, 120) || undefined,
      avoid: avoid.trim().slice(0, 200) || undefined,
    });
  },
});
