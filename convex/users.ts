import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ensureMe, getMe, publicUser } from "./lib/auth";

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export const store = mutation({
  args: { name: v.optional(v.string()), imageUrl: v.optional(v.string()) },
  handler: async (ctx, profile) => (await ensureMe(ctx, profile))._id,
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    return me ? await publicUser(ctx, me) : null;
  },
});

/** Only signed-in people can upload. */
export const generatePhotoUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await ensureMe(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const setPhoto = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const me = await ensureMe(ctx);
    const file = await ctx.db.system.get("_storage", storageId);
    const ok =
      file && file.size <= MAX_PHOTO_BYTES && ["image/jpeg", "image/png", "image/webp"].includes(file.contentType ?? "");
    if (!ok) {
      if (file) await ctx.storage.delete(storageId);
      throw new ConvexError("La foto tiene que ser una imagen de hasta 2 MB.");
    }
    if (me.photoId) await ctx.storage.delete(me.photoId);
    await ctx.db.patch(me._id, { photoId: storageId });
  },
});

export const removePhoto = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await ensureMe(ctx);
    if (!me.photoId) return;
    await ctx.storage.delete(me.photoId);
    await ctx.db.patch(me._id, { photoId: undefined });
  },
});
