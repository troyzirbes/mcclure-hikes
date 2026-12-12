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
