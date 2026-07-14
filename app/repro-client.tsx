"use client";

import { ConvexQueryCacheProvider } from "convex-helpers/react/cache";
import { usePaginatedQuery } from "convex-helpers/react/cache";
import {
  ConvexProvider,
  ConvexReactClient,
  useMutation,
} from "convex/react";
import type { PaginationOptions, PaginationResult } from "convex/server";
import { makeFunctionReference } from "convex/server";
import { Component, useMemo, useState, type ReactNode } from "react";

const VIEWER = "issue-505-demo";
const PAGE_SIZE = 4;

type ReproItem = {
  _id: string;
  name: string;
  sort: number;
  isFavorite: boolean;
};

type ListArgs = {
  viewer: string;
  onlyFavorites: boolean;
  paginationOpts: PaginationOptions;
};

const listItems = makeFunctionReference<
  "query",
  ListArgs,
  PaginationResult<ReproItem>
>("items:list");

const seedItems = makeFunctionReference<
  "mutation",
  { viewer: string },
  { created: number }
>("items:seed");

const toggleFavorite = makeFunctionReference<
  "mutation",
  { viewer: string; itemId: string },
  { isFavorite: boolean }
>("items:toggleFavorite");

const PREVIEW_ITEMS: ReproItem[] = [
  "Alder", "Birch", "Cedar", "Dogwood", "Elm", "Fir", "Ginkgo", "Hazel",
  "Ironwood", "Juniper", "Linden", "Maple", "Oak", "Pine", "Redwood", "Spruce",
].map((name, index) => ({
  _id: `preview-${index + 1}`,
  name,
  sort: index + 1,
  isFavorite: index < 3,
}));

type ReproViewProps = {
  items: ReproItem[];
  mode: "Convex live" | "Preview mode";
  status: string;
  event: { kind: "info" | "error"; message: string } | null;
  canLoadMore: boolean;
  busy: boolean;
  onSeed: () => void;
  onLoadMore: () => void;
  onToggle: (item: ReproItem) => void;
};

function ReproView({
  items,
  mode,
  status,
  event,
  canLoadMore,
  busy,
  onSeed,
  onLoadMore,
  onToggle,
}: ReproViewProps) {
  return (
    <main className="repro-page">
      <header className="repro-header">
        <div>
          <p className="eyebrow">Convex · issue #505</p>
          <h1>Favorites-first pagination</h1>
          <p className="lede">
            A minimal web reproduction of a paginated query whose filter depends
            on another reactive table. Changing a favorite changes the query
            shape while its cursor is still in use.
          </p>
        </div>
        <span className="mode-badge">
          <span className="mode-dot" aria-hidden="true" />
          {mode}
        </span>
      </header>

      <section className="repro-card" aria-label="Interactive pagination reproduction">
        <div className="steps">
          <div className="step">
            <span className="step-number">01 · Prepare</span>
            <p className="step-copy">Seed the list, then load at least one extra page.</p>
          </div>
          <div className="step">
            <span className="step-number">02 · Mutate</span>
            <p className="step-copy">Toggle any item after a cursor has been created.</p>
          </div>
          <div className="step">
            <span className="step-number">03 · Continue</span>
            <p className="step-copy">Load the next page with the now-stale cursor.</p>
          </div>
        </div>

        <div className="toolbar">
          <div className="status-group" aria-live="polite">
            <p className="status-title">{items.length} visible items</p>
            <p className="status-detail">{status}</p>
          </div>
          <div className="actions">
            <button className="button button-secondary" onClick={onSeed} disabled={busy}>
              Seed data
            </button>
            <button
              className="button button-primary"
              onClick={onLoadMore}
              disabled={!canLoadMore || busy}
            >
              Load next page
            </button>
          </div>
        </div>

        {event ? (
          <div className={`event ${event.kind === "error" ? "error" : ""}`} role="status">
            <span className="event-mark" aria-hidden="true">
              {event.kind === "error" ? "!" : "i"}
            </span>
            <span>{event.message}</span>
          </div>
        ) : null}

        <div className="list-shell">
          <div className="list-head" aria-hidden="true">
            <span>Order</span>
            <span>Item</span>
            <span>Favorite</span>
          </div>
          {items.length > 0 ? (
            <ol className="item-list">
              {items.map((item, index) => (
                <li className="item-row" key={item._id}>
                  <span className="item-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="item-name">
                    {item.name}
                    <span className="item-meta">
                      {item.isFavorite ? "favorites query" : "non-favorites query"}
                    </span>
                  </span>
                  <button
                    className={`favorite-button ${item.isFavorite ? "active" : ""}`}
                    onClick={() => onToggle(item)}
                    disabled={busy}
                    aria-label={`${item.isFavorite ? "Remove" : "Add"} ${item.name} ${
                      item.isFavorite ? "from" : "to"
                    } favorites`}
                    aria-pressed={item.isFavorite}
                  >
                    <span aria-hidden="true">{item.isFavorite ? "★" : "☆"}</span>
                    <span>{item.isFavorite ? "Saved" : "Save"}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="empty-state">
              <strong>No items yet</strong>
              Seed the Convex tables to begin the reproduction.
            </div>
          )}
        </div>
      </section>

      <div className="notes">
        <aside className="note">
          <p className="note-label">Query shape</p>
          <p>
            Two paginated queries share one function: <code>onlyFavorites: true</code> and
            <code> false</code>. The server reads favorite IDs before building each filter.
          </p>
        </aside>
        <aside className="note">
          <p className="note-label">Expected observation</p>
          <p>
            Convex cursors only continue the same query. A favorite mutation can therefore
            trigger <code>InvalidCursor</code> or a pagination reset. See the{
            " "
            }<a
              className="inline-link"
              href="https://github.com/get-convex/convex-backend/issues/505"
              target="_blank"
              rel="noreferrer"
            >
              original issue
            </a>.
          </p>
        </aside>
      </div>
    </main>
  );
}

function LiveRepro() {
  const favoritePage = usePaginatedQuery(
    listItems,
    { viewer: VIEWER, onlyFavorites: true },
    { initialNumItems: PAGE_SIZE, customPagination: true },
  );
  const regularPage = usePaginatedQuery(
    listItems,
    { viewer: VIEWER, onlyFavorites: false },
    { initialNumItems: PAGE_SIZE, customPagination: true },
  );
  const seed = useMutation(seedItems);
  const toggle = useMutation(toggleFavorite);
  const [busy, setBusy] = useState(false);
  const [event, setEvent] = useState<ReproViewProps["event"]>(null);

  const items = useMemo(
    () => [...favoritePage.results, ...regularPage.results],
    [favoritePage.results, regularPage.results],
  );
  const canLoadMore =
    favoritePage.status === "CanLoadMore" || regularPage.status === "CanLoadMore";

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setEvent(null);
    try {
      await action();
    } catch (error) {
      setEvent({
        kind: "error",
        message: error instanceof Error ? error.message : "The Convex action failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleLoadMore = () => {
    if (favoritePage.status === "CanLoadMore") {
      favoritePage.loadMore(PAGE_SIZE);
      return;
    }
    if (regularPage.status === "CanLoadMore") {
      regularPage.loadMore(PAGE_SIZE);
    }
  };

  return (
    <ReproView
      items={items}
      mode="Convex live"
      status={`favorites=${favoritePage.status} · others=${regularPage.status}`}
      event={event}
      canLoadMore={canLoadMore}
      busy={busy || favoritePage.isLoading || regularPage.isLoading}
      onSeed={() =>
        void run(async () => {
          const result = await seed({ viewer: VIEWER });
          setEvent({
            kind: "info",
            message:
              result.created > 0
                ? `Created ${result.created} items. Load another page before toggling a favorite.`
                : "Data already exists. Load another page before toggling a favorite.",
          });
        })
      }
      onLoadMore={handleLoadMore}
      onToggle={(item) =>
        void run(async () => {
          await toggle({ viewer: VIEWER, itemId: item._id });
          setEvent({
            kind: "info",
            message: `${item.name} changed groups reactively. Now load the next page.`,
          });
        })
      }
    />
  );
}

function PreviewRepro() {
  const [items, setItems] = useState(PREVIEW_ITEMS);
  const [visibleRegular, setVisibleRegular] = useState(PAGE_SIZE);
  const [queryChanged, setQueryChanged] = useState(false);
  const [event, setEvent] = useState<ReproViewProps["event"]>({
    kind: "info",
    message: "Preview mode simulates the reactive reset. Add NEXT_PUBLIC_CONVEX_URL for the live backend.",
  });

  const orderedItems = useMemo(() => {
    const favorites = items.filter((item) => item.isFavorite);
    const regular = items.filter((item) => !item.isFavorite).slice(0, visibleRegular);
    return [...favorites, ...regular];
  }, [items, visibleRegular]);

  const handleLoadMore = () => {
    if (queryChanged) {
      setVisibleRegular(PAGE_SIZE);
      setQueryChanged(false);
      setEvent({
        kind: "error",
        message:
          "InvalidCursor: the favorite-ID filter changed. The cached hook discards the stale cursor and restarts pagination.",
      });
      return;
    }
    setVisibleRegular((count) => Math.min(count + PAGE_SIZE, items.length));
    setEvent({
      kind: "info",
      message: "A continuation cursor now exists. Toggle a favorite, then load the next page.",
    });
  };

  return (
    <ReproView
      items={orderedItems}
      mode="Preview mode"
      status={`favorites=reactive · others=${
        visibleRegular >= items.filter((item) => !item.isFavorite).length ? "Exhausted" : "CanLoadMore"
      }`}
      event={event}
      canLoadMore={true}
      busy={false}
      onSeed={() => {
        setItems(PREVIEW_ITEMS);
        setVisibleRegular(PAGE_SIZE);
        setQueryChanged(false);
        setEvent({ kind: "info", message: "Preview data reset to its initial state." });
      }}
      onLoadMore={handleLoadMore}
      onToggle={(selected) => {
        setItems((current) =>
          current.map((item) =>
            item._id === selected._id
              ? { ...item, isFavorite: !item.isFavorite }
              : item,
          ),
        );
        setQueryChanged(true);
        setEvent({
          kind: "info",
          message: `${selected.name} moved between the two reactive result sets. Load the next page.`,
        });
      }}
    />
  );
}

type BoundaryState = { error: Error | null };

class ReproErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="repro-page">
          <div className="repro-card empty-state" role="alert">
            <strong>Convex returned an error</strong>
            <p>{this.state.error.message}</p>
            <button
              className="button button-primary"
              onClick={() => this.setState({ error: null })}
            >
              Reset the view
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export function FavoritesPaginationRepro() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const client = useMemo(
    () => (convexUrl ? new ConvexReactClient(convexUrl) : null),
    [convexUrl],
  );

  if (!client) {
    return <PreviewRepro />;
  }

  return (
    <ReproErrorBoundary>
      <ConvexProvider client={client}>
        <ConvexQueryCacheProvider>
          <LiveRepro />
        </ConvexQueryCacheProvider>
      </ConvexProvider>
    </ReproErrorBoundary>
  );
}
