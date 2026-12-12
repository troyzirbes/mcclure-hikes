import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
export type Hike = Database["public"]["Tables"]["hikes"]["Row"];
export const states = ["Ohio", "Pennsylvania", "West Virginia"] as const;
export const household = ["Zade", "Josh", "Carlos", "Troy"] as const;
export const householdPets = ["Athena", "Nyx"] as const;
export const hikeInput = z.object({
  id: z.string().uuid().optional(),
  placeId: z.string().min(1).max(300),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((d) => !Number.isNaN(Date.parse(d)), "Choose a valid date."),
  attendees: z.array(z.string().trim().min(1).max(100)).max(30),
  friends: z.array(z.string().trim().min(1).max(100)).max(30).default([]),
  pets: z.array(z.string().trim().min(1).max(100)).max(30).default([]),
  trailheads: z.array(z.string().trim().min(1).max(200)).max(30),
  notes: z.string().max(5000),
});
export type HikeInput = z.infer<typeof hikeInput>;
export type Place = { id: string; name: string; address: string };
export function splitEntries(value: string) {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
export function inRegion(state: string): state is (typeof states)[number] {
  return states.some((s) => s === state);
}
export function filterHikes(hikes: Hike[], q: string, state: string) {
  const term = q.toLowerCase().trim();
  return hikes.filter(
    (h) =>
      (!state || h.state === state) &&
      [
        h.park_name,
        h.address,
        ...h.attendees,
        ...(h.friends ?? []),
        ...(h.pets ?? []),
        ...h.trailheads,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
}
export type Location = {
  placeId: string;
  name: string;
  address: string;
  state: string;
  visits: Hike[];
  trailheads: string[];
};
/** One location per place: repeat visits are grouped, newest first, and trailheads are listed once. */
export function groupByPlace(hikes: Hike[]): Location[] {
  const places = new Map<string, Location>();
  for (const h of hikes) {
    const at = places.get(h.place_id) ?? {
      placeId: h.place_id,
      name: h.park_name,
      address: h.address,
      state: h.state,
      visits: [],
      trailheads: [],
    };
    at.visits.push(h);
    places.set(h.place_id, at);
  }
  return [...places.values()]
    .map((at) => {
      const visits = [...at.visits].sort((a, b) => b.hike_date.localeCompare(a.hike_date));
      const seen = new Set<string>();
      const trailheads = visits
        .flatMap((v) => v.trailheads)
        .filter((t) => {
          const key = t.trim().toLowerCase();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      return { ...at, visits, trailheads };
    })
    .sort((a, b) => b.visits[0]!.hike_date.localeCompare(a.visits[0]!.hike_date));
}
export function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
