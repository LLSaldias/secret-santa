import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export async function getMe(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

export async function requireMe(ctx: QueryCtx): Promise<Doc<"users">> {
  const me = await getMe(ctx);
  if (!me) throw new ConvexError("Tenés que iniciar sesión.");
  return me;
}

/**
 * Upsert the user from the Clerk identity. Use in mutations.
 * The Clerk→Convex token may not carry name/picture, so `profile` (sent by the
 * client from Clerk's own user object) fills those in. Token claims win.
 */
export async function ensureMe(
  ctx: MutationCtx,
  profile?: { name?: string; imageUrl?: string },
): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Tenés que iniciar sesión.");
  const name = (identity.name ?? identity.givenName ?? profile?.name)?.trim().slice(0, 60);
  const image = identity.pictureUrl ?? profile?.imageUrl;
  const data: Partial<Doc<"users">> = {};
  if (name) data.name = name;
  if (image?.startsWith("https://")) data.imageUrl = image.slice(0, 500);
  if (identity.email) data.email = identity.email;

  const existing = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (existing) {
    const changed = (Object.keys(data) as (keyof typeof data)[]).some((k) => existing[k] !== data[k]);
    if (changed) await ctx.db.patch(existing._id, data);
    return { ...existing, ...data };
  }
  const id = await ctx.db.insert("users", {
    tokenIdentifier: identity.tokenIdentifier,
    name: data.name ?? "Sin nombre",
    email: data.email,
    imageUrl: data.imageUrl,
  });
  return (await ctx.db.get(id))!;
}

export async function getMembership(
  ctx: QueryCtx,
  groupId: Id<"groups">,
  userId: Id<"users">,
) {
  return await ctx.db
    .query("memberships")
    .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", userId))
    .unique();
}

export async function requireGroup(ctx: QueryCtx, groupId: Id<"groups">) {
  const group = await ctx.db.get(groupId);
  if (!group) throw new ConvexError("Ese grupo no existe.");
  return group;
}

export async function requireMember(
  ctx: QueryCtx,
  groupId: Id<"groups">,
  me: Doc<"users">,
) {
  const group = await requireGroup(ctx, groupId);
  const membership = await getMembership(ctx, groupId, me._id);
  if (!membership) throw new ConvexError("No sos parte de este grupo.");
  return { group, membership };
}

export async function requireOwner(
  ctx: QueryCtx,
  groupId: Id<"groups">,
  me: Doc<"users">,
) {
  const res = await requireMember(ctx, groupId, me);
  if (res.group.ownerId !== me._id) {
    throw new ConvexError("Solo quien organiza puede hacer esto.");
  }
  return res;
}

export function requireOpen(group: Doc<"groups">) {
  if (group.status !== "open") {
    throw new ConvexError("El sorteo ya se hizo: esto no se puede cambiar.");
  }
}

/** The photo to show: the uploaded one if any, else the Google one. */
export async function photoUrl(ctx: QueryCtx, u: Doc<"users"> | null) {
  if (!u) return undefined;
  if (u.photoId) return (await ctx.storage.getUrl(u.photoId)) ?? u.imageUrl;
  return u.imageUrl;
}

/** Public view of a user: never the email. */
export async function publicUser(ctx: QueryCtx, u: Doc<"users"> | null) {
  return { id: u?._id, name: u?.name ?? "Sin nombre", imageUrl: await photoUrl(ctx, u) };
}
