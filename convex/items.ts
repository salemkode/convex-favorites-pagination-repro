import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const ITEM_NAMES = [
  "Alder",
  "Birch",
  "Cedar",
  "Dogwood",
  "Elm",
  "Fir",
  "Ginkgo",
  "Hazel",
  "Ironwood",
  "Juniper",
  "Linden",
  "Maple",
  "Oak",
  "Pine",
  "Redwood",
  "Spruce",
];

export const list = query({
  args: {
    viewer: v.string(),
    onlyFavorites: v.boolean(),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { viewer, onlyFavorites, paginationOpts }) => {
    const favorites = await ctx.db
      .query("favorites")
      .withIndex("by_viewer", (q) => q.eq("viewer", viewer))
      .collect();
    const favoriteIds = new Set(favorites.map((favorite) => favorite.itemId));

    const result = await ctx.db
      .query("items")
      .withIndex("by_sort")
      .filter((q) => {
        const isFavorite =
          favoriteIds.size === 0
            ? q.eq(0, 1)
            : q.or(
                ...Array.from(favoriteIds, (itemId) =>
                  q.eq(q.field("_id"), itemId),
                ),
              );
        return onlyFavorites ? isFavorite : q.not(isFavorite);
      })
      .paginate(paginationOpts);

    return {
      ...result,
      page: result.page.map((item) => ({
        ...item,
        isFavorite: favoriteIds.has(item._id),
      })),
    };
  },
});

export const seed = mutation({
  args: { viewer: v.string() },
  handler: async (ctx, { viewer }) => {
    const existingItems = await ctx.db.query("items").withIndex("by_sort").collect();
    const itemIds =
      existingItems.length > 0
        ? existingItems.map((item) => item._id)
        : await Promise.all(
            ITEM_NAMES.map((name, index) =>
              ctx.db.insert("items", { name, sort: index + 1 }),
            ),
          );

    const existingFavorites = await ctx.db
      .query("favorites")
      .withIndex("by_viewer", (q) => q.eq("viewer", viewer))
      .collect();
    if (existingFavorites.length === 0) {
      await Promise.all(
        itemIds.slice(0, 3).map((itemId) =>
          ctx.db.insert("favorites", { viewer, itemId }),
        ),
      );
    }

    return { created: existingItems.length === 0 ? itemIds.length : 0 };
  },
});

export const toggleFavorite = mutation({
  args: {
    viewer: v.string(),
    itemId: v.id("items"),
  },
  handler: async (ctx, { viewer, itemId }) => {
    const existing = await ctx.db
      .query("favorites")
      .withIndex("by_viewer_item", (q) =>
        q.eq("viewer", viewer).eq("itemId", itemId),
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { isFavorite: false };
    }

    await ctx.db.insert("favorites", { viewer, itemId });
    return { isFavorite: true };
  },
});
