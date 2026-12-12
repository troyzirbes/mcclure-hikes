import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { useCallback, useState, lazy, Suspense } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  Mountain,
  Map,
  BookOpen,
  Plus,
  ArrowUpRight,
  Trees,
  Footprints,
  MapPin,
  Search,
  X,
  CalendarDays,
  Users,
  ArrowRight,
  Pencil,
  Trash2,
  Compass,
  Leaf,
  LogOut,
} from "lucide-react";
import { listHikes, removeHike } from "@/lib/hikes.functions";
import { filterHikes, formatDate, states, type Hike } from "@/lib/hikes";
import { useSession } from "@/components/hikes/session";
import { supabase } from "@/integrations/supabase/client";
import HikeForm from "@/components/hikes/HikeForm";
import HikePhotos from "@/components/hikes/HikePhotos";
import SignIn from "@/components/hikes/SignIn";
import Portrait from "@/components/hikes/Portrait";
import trailScene from "@/assets/characters/trail.webp.asset.json";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
const TrailMap = lazy(() => import("@/components/hikes/TrailMap"));
export const Route = createFileRoute("/")({
  validateSearch: z.object({
    q: z.string().default("").catch(""),
    state: z.string().default("").catch(""),
    view: z.string().default("map").catch(""),
  }),
  head: () => ({
    meta: [
      { title: "McClure Hikes™ — Our trail journal" },
      {
        name: "description",
        content:
          "Every trail has a story. Explore our hikes across Ohio, Pennsylvania and West Virginia.",
      },
      { property: "og:title", content: "McClure Hikes™ — Our trail journal" },
      {
        property: "og:description",
        content:
          "A little map of our big adventures. Parks, trails and memories across three states.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});
function Index() {
  const { q, state, view } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user, ready } = useSession();
  const qc = useQueryClient();
  const fetchHikes = useServerFn(listHikes);
  const membership = useQuery({
    queryKey: ["member", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_member");
      if (error) throw new Error("Membership could not be checked.");
      return data === true;
    },
    enabled: ready && !!user,
    retry: false,
  });
  const notMember = !!user && membership.data === false;
  const query = useQuery({
    queryKey: ["hikes", user?.id],
    queryFn: () => fetchHikes(),
    enabled: ready && !!user && membership.data === true,
    retry: false,
  });
  const hikes = query.data ?? [];
  const visible = filterHikes(hikes, q, state);
  const [selected, setSelected] = useState("");
  const [panel, setPanel] = useState<"detail" | "add" | "edit" | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const active = hikes.find((h) => h.id === selected);
  const select = useCallback((id: string) => {
    setSelected(id);
    setPanel("detail");
    setConfirmDelete(false);
  }, []);
  const del = useServerFn(removeHike);
  const deletion = useMutation({
    mutationFn: del,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["hikes"] });
      setPanel(null);
      setSelected("");
      setConfirmDelete(false);
    },
  });
  const add = () => {
    if (notMember) return;
    setPanel("add");
    setConfirmDelete(false);
  };
  const goView = (v: string) => {
    void navigate({ search: (prev) => ({ ...prev, view: v }) });
    setPanel(null);
  };
  const parks = new Set(hikes.map((h) => h.place_id)).size;
  const trails = new Set(hikes.flatMap((h) => h.trailheads)).size;
  const visited = new Set(hikes.map((h) => h.state)).size;
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    setPanel(null);
    setSelected("");
  }
  return (
    <div className="app-shell">
      <header className="site-header">
        <a href="/" className="brand" aria-label="McClure Hikes home">
          <span className="brand-mark">
            <Mountain size={24} strokeWidth={1.6} />
          </span>
          <span>
            McClure Hikes<sup>™</sup>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <button
            className={view !== "journal" ? "nav-link active" : "nav-link"}
            onClick={() => goView("map")}
          >
            <Map size={16} />
            Our map
          </button>
          <button
            className={view === "journal" ? "nav-link active" : "nav-link"}
            onClick={() => goView("journal")}
          >
            <BookOpen size={16} />
            Trail journal
          </button>
        </nav>
        <div className="header-actions">
          {user ? (
            <button className="account-btn" aria-label="Sign out" onClick={() => void signOut()}>
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          ) : (
            <button className="account-btn" onClick={() => setSignIn(true)}>
              Sign in <ArrowUpRight size={14} />
            </button>
          )}
          <button className="primary-btn" onClick={add}>
            <Plus size={17} />
            Log a hike
          </button>
        </div>
      </header>
      <main className="main-wrap">
        {notMember && (
          <div className="member-notice" role="alert">
            <p>
              <strong>{user.email}</strong> isn’t on the McClure Hikes list, so the journal stays
              closed. Sign out and use an approved Google account, or ask Troy to add you.
            </p>
            <button className="text-btn" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        )}
        <section className="intro">
          <img
            className="intro-scene"
            src={trailScene.url}
            alt="Zade, Carlos, Josh and Troy hiking a ridge trail with Athena and Nyx, painted in an animated-film style"
            width={1904}
            height={816}
            fetchPriority="high"
          />
          <div className="intro-copy">
            <div className="eyebrow">
              <span /> OUR HOUSEHOLD, OUTSIDE
            </div>
            <h1>
              A little map.
              <br className="mobile-break" /> <em>A lot of memories.</em>
            </h1>
            <p>The trails we’ve taken. The people who came along. The places we’ll never forget.</p>
          </div>
        </section>
        <section className="stats" aria-label="Journal summary">
          <Stat icon={<Footprints size={21} />} value={hikes.length} label="Hikes together" />
          <Stat icon={<Trees size={22} />} value={parks} label="Parks explored" />
          <Stat icon={<MapPin size={21} />} value={trails} label="Trailheads completed" />
          <Stat icon={<Compass size={21} />} value={`${visited} / 3`} label="States wandered" />
        </section>
        <section className="explorer">
          <div className="explorer-toolbar">
            <div className="view-switch" aria-label="View">
              <button aria-pressed={view !== "journal"} onClick={() => goView("map")}>
                <Map size={16} />
                Map view
              </button>
              <button aria-pressed={view === "journal"} onClick={() => goView("journal")}>
                <BookOpen size={16} />
                Journal
              </button>
            </div>
            <div className="state-filters" aria-label="Filter by state">
              {["All states", ...states].map((s) => (
                <button
                  key={s}
                  className={state === (s === "All states" ? "" : s) ? "selected" : ""}
                  onClick={() =>
                    void navigate({
                      search: (prev) => ({ ...prev, state: s === "All states" ? "" : s }),
                    })
                  }
                >
                  {s}
                </button>
              ))}
            </div>
            <span className="places-count">
              {visible.length} {visible.length === 1 ? "hike" : "hikes"} on the map
            </span>
          </div>
          <div className={`explorer-body ${view === "journal" ? "journal-mode" : ""}`}>
            <aside className="hike-sidebar">
              <div className="sidebar-title">
                <div>
                  <span className="eyebrow">THE PLACES WE’VE BEEN</span>
                  <h2>Our trail collection</h2>
                </div>
                <span className="count-badge">{visible.length}</span>
              </div>
              <label className="journal-search">
                <Search size={17} />
                <input
                  aria-label="Search hikes"
                  placeholder="Find a park, trail or person…"
                  value={q}
                  onChange={(e) =>
                    void navigate({
                      search: (prev) => ({ ...prev, q: e.target.value }),
                      replace: true,
                    })
                  }
                />
                {q && (
                  <button
                    aria-label="Clear search"
                    onClick={() => void navigate({ search: (prev) => ({ ...prev, q: "" }) })}
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
              {query.isPending && user && !notMember ? (
                <p className="sidebar-message">Gathering your trail memories…</p>
              ) : query.error ? (
                <div className="sidebar-message">
                  <p role="alert">Your hikes couldn’t be loaded.</p>
                  <button className="text-btn" onClick={() => void query.refetch()}>
                    Try again
                  </button>
                </div>
              ) : visible.length ? (
                <div className="hike-list">
                  {visible.map((h) => (
                    <button
                      className={`hike-card ${selected === h.id ? "selected" : ""}`}
                      key={h.id}
                      onClick={() => select(h.id)}
                    >
                      <div className="park-icon">
                        <Trees size={21} />
                      </div>
                      <div>
                        <span className="state-label">{h.state}</span>
                        <h3>{h.park_name}</h3>
                        <span className="card-date">
                          <CalendarDays size={12} />
                          {formatDate(h.hike_date)}
                        </span>
                        <p>
                          {h.trailheads.length} trailheads · {h.attendees.length + h.friends.length}{" "}
                          hikers{h.pets.length ? ` · ${h.pets.length} pets` : ""}
                        </p>
                      </div>
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-collection">
                  <div className="empty-art">
                    <Trees size={54} strokeWidth={1} />
                    <Footprints size={24} strokeWidth={1.3} />
                    <span />
                  </div>
                  <h3>
                    {q || state ? "No hikes here just yet." : "Every story starts with a trail."}
                  </h3>
                  <p>
                    {q || state
                      ? "Try another search or state, or add a new adventure."
                      : "Your collection is waiting for its first adventure. Let’s put a memory on the map."}
                  </p>
                  <button className="text-btn" onClick={add}>
                    Log {hikes.length ? "a new" : "your first"} hike <ArrowRight size={15} />
                  </button>
                </div>
              )}
              <div className="sidebar-foot">
                <Leaf size={15} />
                <span>A few miles. A little closer together.</span>
              </div>
            </aside>
            {view !== "journal" && (
              <div className="map-wrap">
                <ClientOnly
                  fallback={<div className="map-surface map-loading">Opening the map…</div>}
                >
                  <Suspense
                    fallback={<div className="map-surface map-loading">Opening the map…</div>}
                  >
                    <TrailMap hikes={visible} selected={selected} onSelect={select} state={state} />
                  </Suspense>
                </ClientOnly>
              </div>
            )}
            {panel && (
              <aside
                className="detail-panel"
                aria-label={panel === "detail" ? "Hike details" : "Hike entry"}
              >
                <div className="panel-top">
                  <span>
                    {panel === "detail"
                      ? "TRAIL MEMORIES"
                      : panel === "edit"
                        ? "EDIT YOUR HIKE"
                        : "LOG A HIKE"}
                  </span>
                  <button
                    aria-label="Close panel"
                    onClick={() => {
                      setPanel(null);
                      setConfirmDelete(false);
                    }}
                  >
                    <X size={19} />
                  </button>
                </div>
                {panel === "add" || panel === "edit" ? (
                  <HikeForm
                    key={panel === "edit" ? selected : "new"}
                    {...(panel === "edit" && active ? { existing: active } : {})}
                    onDone={(id) => select(id)}
                  />
                ) : (
                  active && (
                    <div className="hike-detail">
                      <div className="detail-icon">
                        <Trees size={34} strokeWidth={1.4} />
                      </div>
                      <span className="state-label">{active.state}</span>
                      <h2>{active.park_name}</h2>
                      <p className="detail-address">
                        <MapPin size={14} />
                        {active.address}
                      </p>
                      <div className="detail-section">
                        <h4>
                          <CalendarDays size={16} />
                          WHEN WE WENT
                        </h4>
                        <p>{formatDate(active.hike_date)}</p>
                      </div>
                      <div className="detail-section">
                        <h4>
                          <Users size={16} />
                          HOUSEHOLD HIKERS
                        </h4>
                        <div className="attendee-tags">
                          {active.attendees.length ? (
                            active.attendees.map((a, i) => (
                              <span key={`${a}-${i}`}>
                                <Portrait name={a} />
                                {a}
                              </span>
                            ))
                          ) : (
                            <p>No attendees recorded.</p>
                          )}
                        </div>
                      </div>
                      <div className="detail-section">
                        <h4>
                          <Users size={16} />
                          FRIENDS WHO JOINED
                        </h4>
                        <div className="attendee-tags">
                          {active.friends.length ? (
                            active.friends.map((name, i) => (
                              <span key={`${name}-${i}`}>
                                <Portrait name={name} />
                                {name}
                              </span>
                            ))
                          ) : (
                            <p>No friends recorded.</p>
                          )}
                        </div>
                      </div>
                      <div className="detail-section">
                        <h4>
                          <Footprints size={16} />
                          PETS ON THE TRAIL
                        </h4>
                        <div className="attendee-tags pet-tags">
                          {active.pets.length ? (
                            active.pets.map((name, i) => (
                              <span key={`${name}-${i}`}>
                                <Portrait name={name} />
                                {name}
                              </span>
                            ))
                          ) : (
                            <p>No pets recorded.</p>
                          )}
                        </div>
                      </div>
                      <div className="detail-section">
                        <h4>
                          <Footprints size={16} />
                          TRAILHEADS COMPLETED
                        </h4>
                        {active.trailheads.length ? (
                          active.trailheads.map((t, i) => (
                            <p className="trail-row" key={`${t}-${i}`}>
                              <span className="trail-dot" />
                              {t}
                            </p>
                          ))
                        ) : (
                          <p>No trailheads recorded.</p>
                        )}
                      </div>
                      {active.notes && (
                        <div className="detail-section">
                          <h4>
                            <BookOpen size={16} />
                            LITTLE THINGS TO REMEMBER
                          </h4>
                          <p className="trail-notes">{active.notes}</p>
                        </div>
                      )}
                      {Date.now() - Date.parse(active.coordinates_at) >= 30 * 86400000 && (
                        <p className="field-help">
                          Edit and save this hike to refresh its map location.
                        </p>
                      )}
                      <HikePhotos key={active.id} hikeId={active.id} park={active.park_name} />
                      <div className="detail-actions">
                        <button className="text-btn" onClick={() => setPanel("edit")}>
                          <Pencil size={14} />
                          Edit hike
                        </button>
                        <button className="text-btn danger" onClick={() => setConfirmDelete(true)}>
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                      {confirmDelete && (
                        <div className="delete-confirm">
                          <p>Remove this hike from your journal?</p>
                          <button
                            className="danger"
                            disabled={deletion.isPending}
                            onClick={() => deletion.mutate({ data: { id: active.id } })}
                          >
                            Yes, remove hike
                          </button>
                          <button onClick={() => setConfirmDelete(false)}>Keep this memory</button>
                        </div>
                      )}
                      {deletion.error && (
                        <p role="alert" className="form-error">
                          {deletion.error.message}
                        </p>
                      )}
                    </div>
                  )
                )}
              </aside>
            )}
          </div>
        </section>
        <section className="region-note">
          <div className="region-note-icon">
            <Portrait name="Athena" />
          </div>
          <div>
            <span className="eyebrow">THREE STATES. ENDLESS ADVENTURES.</span>
            <h2>Our own backyard is pretty extraordinary.</h2>
            <p>
              From Ohio’s woodlands to Pennsylvania’s ridgelines and West Virginia’s wild hills.
            </p>
          </div>
          <div className="region-abbreviations">
            <span>OH</span>
            <i>·</i>
            <span>PA</span>
            <i>·</i>
            <span>WV</span>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <span>
          McClure Hikes<sup>™</sup> <span className="footer-divider">/</span> Our ongoing outdoor
          story.
        </span>
        <span>
          Made for muddy boots & good company <Leaf size={13} />
        </span>
      </footer>
      <Dialog open={signIn} onOpenChange={setSignIn}>
        <DialogContent className="signin-dialog">
          <DialogTitle>Welcome to the trail journal.</DialogTitle>
          <DialogDescription>The household’s shared record of days well spent outside.</DialogDescription>
          <SignIn />
        </DialogContent>
      </Dialog>
    </div>
  );
}
function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number | string;
  label: string;
}) {
  return (
    <div className="stat">
      <span className="stat-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
