import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hikeInput } from "./hikes";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
// Only approved household members may read, change or trigger billable lookups.
async function requireMember(supabase: SupabaseClient<Database>) {
  const { data, error } = await supabase.rpc("is_member");
  if (error || data !== true) throw new Error("This Google account is not on the McClure Hikes list.");
}
export const findPlaces = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ query: z.string().trim().min(3).max(160) }))
  .handler(async ({ data, context }) => {
    await requireMember(context.supabase);
    const { searchPlaces } = await import("./places.server");
    return searchPlaces(data.query);
  });
export const listHikes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireMember(context.supabase);
    const { data, error } = await context.supabase
      .from("hikes")
      .select("*")
      .order("hike_date", { ascending: false })
      .limit(1000);
    if (error) throw new Error("Your hikes could not be loaded. Please try again.");
    // Google permits storing coordinates for at most 30 days. Hide expired pins until refreshed on save.
    return data.map((h) => ({ ...h, coordinates_at: h.coordinates_at }));
  });
export const saveHike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(hikeInput)
  .handler(async ({ data, context }) => {
    await requireMember(context.supabase);
    const { getPlace } = await import("./places.server");
    const { data: existing } = data.id
      ? await context.supabase.from("hikes").select("*").eq("id", data.id).single()
      : { data: null };
    const place =
      existing &&
      existing.place_id === data.placeId &&
      Date.now() - Date.parse(existing.coordinates_at) < 29 * 86400000
        ? {
            park_name: existing.park_name,
            place_id: existing.place_id,
            address: existing.address,
            latitude: existing.latitude,
            longitude: existing.longitude,
            state: existing.state,
          }
        : await getPlace(data.placeId);
    const values = {
      ...place,
      user_id: existing?.user_id ?? context.userId,
      hike_date: data.date,
      attendees: data.attendees,
      friends: data.friends,
      pets: data.pets,
      trailheads: data.trailheads,
      notes: data.notes,
      coordinates_at:
        existing &&
        existing.place_id === data.placeId &&
        Date.now() - Date.parse(existing.coordinates_at) < 29 * 86400000
          ? existing.coordinates_at
          : new Date().toISOString(),
    };
    const query = data.id
      ? context.supabase.from("hikes").update(values).eq("id", data.id)
      : context.supabase.from("hikes").insert(values);
    const { data: record, error } = await query.select().single();
    if (error) throw new Error("This hike could not be saved. Please try again.");
    return record;
  });
export const removeHike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireMember(context.supabase);
    const { data: photos, error: photoError } = await context.supabase
      .from("hike_photos")
      .select("storage_path")
      .eq("hike_id", data.id);
    if (photoError) throw new Error("The hike’s photos could not be checked. Please try again.");
    if (photos.length) {
      const { error } = await context.supabase.storage
        .from("hike-photos")
        .remove(photos.map((p) => p.storage_path));
      if (error) throw new Error("The hike’s photos could not be removed. Please try again.");
    }
    const { error } = await context.supabase.from("hikes").delete().eq("id", data.id);
    if (error) throw new Error("This hike could not be removed.");
    return { ok: true };
  });
