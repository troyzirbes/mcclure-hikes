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
export function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
