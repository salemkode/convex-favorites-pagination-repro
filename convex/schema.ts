import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  items: defineTable({
    name: v.string(),
    sort: v.number(),
  }).index("by_sort", ["sort"]),
  favorites: defineTable({
    viewer: v.string(),
    itemId: v.id("items"),
  })
    .index("by_viewer", ["viewer"])
    .index("by_viewer_item", ["viewer", "itemId"]),
});
