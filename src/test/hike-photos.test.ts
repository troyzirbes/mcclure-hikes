import { describe, it, expect } from "vitest";
import { validatePhoto, maxPhotoSize } from "@/lib/hike-photos";
import { household, hikeInput, filterHikes, type Hike } from "@/lib/hikes";
describe("Hike photos and companions", () => {
  it("offers the four named core household hikers", () =>
    expect(household).toEqual(["Zade", "Josh", "Carlos", "Troy"]));
  it("keeps friends and pets separate from the core household", () => {
    const h = hikeInput.parse({
      placeId: "park",
      date: "2026-12-12",
      attendees: ["Zade", "Troy"],
      friends: ["Sam"],
      pets: ["Scout"],
      trailheads: [],
      notes: "",
    });
    expect(h.attendees).toEqual(["Zade", "Troy"]);
    expect(h.friends).toEqual(["Sam"]);
    expect(h.pets).toEqual(["Scout"]);
  });
  it("finds hikes by a friend or pet", () => {
    const h: Hike = {
      id: '00000000-0000-0000-0000-000000000001', user_id: '00000000-0000-0000-0000-000000000002',
      place_id: 'test-park', hike_date: '2026-12-12', coordinates_at: '2026-12-12T12:00:00Z', created_at: '2026-12-12T12:00:00Z',
      latitude: 0, longitude: 0, notes: '',
      park_name: "Park",
      address: "Ohio",
      state: "Ohio",
      attendees: [],
      trailheads: [],
      friends: ["Sam"],
      pets: ["Scout"],
    };
    expect(filterHikes([h], "Sam", "")).toHaveLength(1);
    expect(filterHikes([h], "Scout", "")).toHaveLength(1);
  });
  it.each(["image/jpeg", "image/png", "image/webp"])("accepts %s hike photos", (type) =>
    expect(validatePhoto({ type, size: 1024 })).toBe(""),
  );
  it("rejects non-image uploads", () =>
    expect(validatePhoto({ type: "application/pdf", size: 1024 })).not.toBe(""));
  it("rejects photos larger than 10 MB", () =>
    expect(validatePhoto({ type: "image/jpeg", size: maxPhotoSize + 1 })).not.toBe(""));
  it("accepts a photo at the size limit", () =>
    expect(validatePhoto({ type: "image/jpeg", size: maxPhotoSize })).toBe(""));
  it("rejects empty images", () =>
    expect(validatePhoto({ type: "image/png", size: 0 })).not.toBe(""));
});
