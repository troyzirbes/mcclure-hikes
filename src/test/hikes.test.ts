import { describe, it, expect } from "vitest";
import { hikeInput, splitEntries, inRegion, filterHikes, type Hike } from "@/lib/hikes";
describe("Household hiking records", () => {
  it("keeps dates, attendees and completed trailheads distinct", () => {
    const hike = hikeInput.parse({
      placeId: "park-id",
      date: "2026-12-12",
      attendees: ["Troy", "McClure"],
      trailheads: ["North trailhead"],
      notes: "A day outside",
    });
    expect(hike.date).toBe("2026-12-12");
    expect(hike.attendees).toEqual(["Troy", "McClure"]);
    expect(hike.trailheads).toEqual(["North trailhead"]);
  });
  it.each(["Ohio", "Pennsylvania", "West Virginia"])("allows %s in the surrounding region", (s) =>
    expect(inRegion(s)).toBe(true),
  );
  it("does not treat a different state as part of the requested region", () =>
    expect(inRegion("California")).toBe(false));
  it("separates attendee and trailhead input by commas", () =>
    expect(splitEntries("Troy, McClure, ")).toEqual(["Troy", "McClure"]));
  it("finds hikes by park, trailhead or attendee and respects the state", () => {
    const rows = [
      {
        park_name: "Woodland Park",
        address: "Ohio",
        state: "Ohio",
        attendees: ["Troy"],
        trailheads: ["North trailhead"],
      } as Hike,
    ];
    expect(filterHikes(rows, "Troy", "Ohio")).toHaveLength(1);
    expect(filterHikes(rows, "North", "Ohio")).toHaveLength(1);
    expect(filterHikes(rows, "Woodland", "Pennsylvania")).toHaveLength(0);
  });
});
import { portraitFor } from "@/lib/characters";
import { householdPets } from "@/lib/hikes";
describe("Painted characters", () => {
  it.each(["Zade", "Josh", "Carlos", "Troy", "Athena", "Nyx"])("has a portrait for %s", (n) =>
    expect(portraitFor(n)).toBeTruthy(),
  );
  it("offers Athena and Nyx as household pets", () =>
    expect(householdPets).toEqual(["Athena", "Nyx"]));
  it("gives friends outside the household no portrait", () =>
    expect(portraitFor("Sam")).toBeUndefined());
});
import { groupByPlace } from "@/lib/hikes";
describe("Repeat visits to the same location", () => {
  const visit = (id: string, place: string, date: string, trailheads: string[]) =>
    ({
      id,
      place_id: place,
      park_name: `Park ${place}`,
      address: "",
      state: "Ohio",
      hike_date: date,
      trailheads,
    }) as unknown as Hike;
  it("lists a location once and adds new and repeat trailheads to it", () => {
    const places = groupByPlace([
      visit("1", "a", "2026-05-01", ["North trailhead"]),
      visit("2", "b", "2026-06-01", ["Ridge"]),
      visit("3", "a", "2026-12-12", ["north trailhead", "Falls trailhead"]),
    ]);
    expect(places.map((p) => p.placeId)).toEqual(["a", "b"]);
    expect(places[0]!.visits.map((v) => v.id)).toEqual(["3", "1"]);
    expect(places[0]!.trailheads).toEqual(["north trailhead", "Falls trailhead"]);
  });
});
