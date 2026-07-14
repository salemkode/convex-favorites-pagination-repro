# Convex favorites-first pagination reproduction

Minimal web reproduction for [get-convex/convex-backend#505](https://github.com/get-convex/convex-backend/issues/505).

**Live demo:** [convex-favorites-cursor-repro.jyrwkv74p4.chatgpt.site](https://convex-favorites-cursor-repro.jyrwkv74p4.chatgpt.site)

The backend reads a viewer's favorite IDs, builds a data-dependent filter, then paginates the filtered `items` query. The web client runs the same paginated function twice—favorites and non-favorites—and combines the results.

## Run with Convex

```bash
npm install
npx convex dev
```

Copy the deployment URL printed by Convex into `.env.local`:

```bash
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
```

Then start the web view:

```bash
npm run dev
```

Open the local URL, seed the data, load another page, toggle a favorite, and load the next page. Without `NEXT_PUBLIC_CONVEX_URL`, the page runs a small browser-only simulation of the same cursor invalidation/reset sequence.

## Relevant files

- `convex/items.ts` contains the data-dependent paginated query and mutations.
- `convex/schema.ts` contains the minimal two-table schema.
- `app/repro-client.tsx` runs the two paginated queries and renders the view.
