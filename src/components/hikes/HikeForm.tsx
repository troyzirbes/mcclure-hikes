import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, MapPin, ArrowLeft, Check, LoaderCircle } from "lucide-react";
import { findPlaces, saveHike } from "@/lib/hikes.functions";
import { splitEntries, household, householdPets, type Hike, type Place } from "@/lib/hikes";
import Portrait from "./Portrait";
import { useSession } from "./session";
import SignIn from "./SignIn";
export default function HikeForm({
  existing,
  at,
  onDone,
}: {
  existing?: Hike;
  /** Location to add another visit to, so the park is already chosen. */
  at?: Place;
  onDone: (id: string) => void;
}) {
  const { user } = useSession();
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<Place | null>(
    existing
      ? { id: existing.place_id, name: existing.park_name, address: existing.address }
      : (at ?? null),
  );
  const [date, setDate] = useState(existing?.hike_date ?? "");
  const [attendees, setAttendees] = useState(existing?.attendees.join(", ") ?? "");
  const [friends, setFriends] = useState(existing?.friends.join(", ") ?? "");
  const [pets, setPets] = useState(existing?.pets.join(", ") ?? "");
  const [trails, setTrails] = useState(existing?.trailheads.join(", ") ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const find = useServerFn(findPlaces);
  const save = useServerFn(saveHike);
  const search = useMutation({ mutationFn: find });
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (h) => {
      await qc.invalidateQueries({ queryKey: ["hikes"] });
      onDone(h.id);
    },
  });
  if (!user)
    return (
      <div className="entry-signin">
        <div className="empty-icon">
          <MapPin size={28} />
        </div>
        <h3>A new memory starts here.</h3>
        <SignIn />
      </div>
    );
  return (
    <div className="hike-form">
      <span className="eyebrow">{existing ? "REVISIT A MEMORY" : "ANOTHER DAY OUTSIDE"}</span>
      <h3>{existing ? "Edit your hike" : "Where did we wander?"}</h3>
      <p className="form-intro">Find the park. Remember the little things.</p>
      {!place ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search.mutate({ data: { query } });
            }}
          >
            <label htmlFor="park-search">Park or trailhead name</label>
            <div className="place-search">
              <input
                id="park-search"
                placeholder="Search for a park or trailhead…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                minLength={3}
                maxLength={160}
                required
              />
              <button
                className="primary-btn"
                disabled={search.isPending}
                aria-label="Search places"
              >
                {search.isPending ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <Search size={18} />
                )}
              </button>
            </div>
          </form>
          <p className="field-help">Search Ohio, Pennsylvania or West Virginia.</p>
          {search.error && (
            <p role="alert" className="form-error">
              {search.error.message}
            </p>
          )}
          {search.data && (
            <div className="place-results">
              {search.data.length === 0 ? (
                <p>No places found. Try a park name and town.</p>
              ) : (
                search.data.map((p) => (
                  <button key={p.id} onClick={() => setPlace(p)}>
                    <MapPin size={18} />
                    <span>
                      <strong>{p.name}</strong>
                      <small>{p.address}</small>
                    </span>
                  </button>
                ))
              )}
              <small>Place results by Google Maps</small>
            </div>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate({
              data: {
                ...(existing ? { id: existing.id } : {}),
                placeId: place.id,
                date,
                attendees: splitEntries(attendees),
                friends: splitEntries(friends),
                pets: splitEntries(pets),
                trailheads: splitEntries(trails),
                notes,
              },
            });
          }}
        >
          <div className="selected-place">
            <MapPin size={20} />
            <span>
              <strong>{place.name}</strong>
              <small>{place.address}</small>
            </span>
          </div>
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setPlace(null);
              search.reset();
            }}
          >
            <ArrowLeft size={13} /> Choose another place
          </button>
          <label htmlFor="hike-date">Hike date</label>
          <input
            id="hike-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <label htmlFor="attendees">Household hikers</label>
          <div className="household-picks">
            {household.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={splitEntries(attendees).includes(name)}
                onClick={() => {
                  const current = splitEntries(attendees);
                  setAttendees(
                    (current.includes(name)
                      ? current.filter((n) => n !== name)
                      : [...current, name]
                    ).join(", "),
                  );
                }}
              >
                <Portrait name={name} />
                {name}
              </button>
            ))}
          </div>
          <input
            id="attendees"
            placeholder="Names, separated by commas"
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            maxLength={3000}
          />
          <label htmlFor="friends">Friends who joined</label>
          <input
            id="friends"
            placeholder="Friends’ names, separated by commas"
            value={friends}
            onChange={(e) => setFriends(e.target.value)}
            maxLength={3000}
          />
          <label htmlFor="pets">Pets who joined</label>
          <div className="household-picks">
            {householdPets.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={splitEntries(pets).includes(name)}
                onClick={() => {
                  const current = splitEntries(pets);
                  setPets(
                    (current.includes(name)
                      ? current.filter((n) => n !== name)
                      : [...current, name]
                    ).join(", "),
                  );
                }}
              >
                <Portrait name={name} />
                {name}
              </button>
            ))}
          </div>
          <input
            id="pets"
            placeholder="Pets’ names, separated by commas"
            value={pets}
            onChange={(e) => setPets(e.target.value)}
            maxLength={3000}
          />
          <label htmlFor="trailheads">Trailheads completed</label>
          <input
            id="trailheads"
            placeholder="Trail names, separated by commas"
            value={trails}
            onChange={(e) => setTrails(e.target.value)}
            maxLength={6000}
          />
          <label htmlFor="notes">
            Trail notes <span>(optional)</span>
          </label>
          <textarea
            id="notes"
            rows={3}
            placeholder="The views, the weather, the snack stops…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={5000}
          />
          {mutation.error && (
            <p role="alert" className="form-error">
              {mutation.error.message}
            </p>
          )}
          <button className="primary-btn save-btn" disabled={mutation.isPending}>
            {mutation.isPending ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}{" "}
            {mutation.isPending ? "Saving your memory…" : "Save hike"}
          </button>
        </form>
      )}
    </div>
  );
}
