import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    imageUrl: v.optional(v.string()), // from Google, via Clerk
    photoId: v.optional(v.id("_storage")), // uploaded by the person; wins over imageUrl
  }).index("by_token", ["tokenIdentifier"]),

  groups: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    budget: v.number(),
    exchangeDate: v.string(), // YYYY-MM-DD
    inviteCode: v.string(),
    status: v.union(v.literal("open"), v.literal("drawn")),
    drawnAt: v.optional(v.number()),
  }).index("by_invite", ["inviteCode"]),

  // One seat per participant. The organizer writes the names when creating the
  // group; each person claims their seat (sets userId) when they open the link.
  memberships: defineTable({
    groupId: v.id("groups"),
    name: v.string(),
    userId: v.optional(v.id("users")),
    categories: v.array(v.string()),
    sizes: v.optional(v.string()),
    avoid: v.optional(v.string()),
    surprise: v.optional(v.boolean()), // "Sorprendeme": skips loading ideas
  })
    .index("by_group", ["groupId"])
    .index("by_user", ["userId"])
    .index("by_group_user", ["groupId", "userId"]),

  exclusions: defineTable({
    groupId: v.id("groups"),
    a: v.id("memberships"),
    b: v.id("memberships"),
  }).index("by_group", ["groupId"]),

  wishlistItems: defineTable({
    groupId: v.id("groups"),
    userId: v.id("users"),
    title: v.string(),
    note: v.optional(v.string()),
    price: v.optional(v.number()), // legacy: ideas no longer carry a price
    link: v.optional(v.string()),
    icon: v.optional(v.string()), // one of IDEA_ICONS (convex/lib/ideaIcons.ts)
  }).index("by_group_user", ["groupId", "userId"]),

  // PRIVATE: read filtered by the authenticated giver (draw.ts), or by the
  // authenticated receiver for the chat only (chat.ts), never returning the giver.
  assignments: defineTable({
    groupId: v.id("groups"),
    giverId: v.id("memberships"),
    receiverId: v.id("memberships"),
    revealedAt: v.optional(v.number()),
    purchased: v.optional(v.boolean()),
    purchasedItemId: v.optional(v.id("wishlistItems")),
    giverReadAt: v.optional(v.number()), // anonymous chat: last time each side read it
    receiverReadAt: v.optional(v.number()),
  })
    .index("by_group", ["groupId"])
    .index("by_group_giver", ["groupId", "giverId"])
    // Only for the anonymous chat (convex/chat.ts): the receiver finds their own thread.
    // Never used to return who the giver is.
    .index("by_group_receiver", ["groupId", "receiverId"]),

  // Anonymous chat between a giver and their receiver. Belongs to one assignment;
  // deleted with it when the organizer redoes the draw.
  messages: defineTable({
    assignmentId: v.id("assignments"),
    fromGiver: v.boolean(),
    body: v.string(),
  }).index("by_assignment", ["assignmentId"]),
});
