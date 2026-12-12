import { z } from "zod";
import { inRegion } from "./hikes";
const placeSchema = z.object({
  id: z.string(),
  displayName: z.object({ text: z.string() }),
  formattedAddress: z.string().default(""),
  location: z.object({ latitude: z.number(), longitude: z.number() }),
  addressComponents: z
    .array(z.object({ longText: z.string(), types: z.array(z.string()) }))
    .default([]),
});
export async function mapsRequest(path: string, mask: string, body?: object) {
  const key = process.env["GOOGLE_MAPS_API_KEY"];
  const auth = process.env["LOVABLE_API_KEY"];
  if (!key || !auth) throw new Error("Place search is not configured yet.");
  const response = await fetch(`https://connector-gateway.lovable.dev/google_maps/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${auth}`,
      "X-Connection-Api-Key": key,
      "Content-Type": "application/json",
      "X-Goog-FieldMask": mask,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`Google Maps [${response.status}]: ${text}`);
    if (response.status === 403) {
      if (text.includes("API_KEY_HTTP_REFERRER_BLOCKED"))
        throw new Error(
          "Google Maps server key is website-restricted. Its owner must change the server key restrictions in Google Cloud Console.",
        );
      if (text.includes("API_KEY_SERVICE_BLOCKED"))
        throw new Error(
          "Google Maps server key does not allow Places API (New). Its owner must enable that API in Google Cloud Console.",
        );
      throw new Error("Google Maps denied this search (403). Check the connection’s API access.");
    }
    throw new Error(
      `Google Maps could not complete this lookup (${response.status}). Please try again later.`,
    );
  }
  return response.json();
}
export async function searchPlaces(query: string) {
  const raw = await mapsRequest(
    "places/v1/places:searchText",
    "places.id,places.displayName,places.formattedAddress",
    {
      textQuery: query,
      pageSize: 8,
      regionCode: "US",
      locationBias: {
        rectangle: {
          low: { latitude: 37, longitude: -85 },
          high: { latitude: 43, longitude: -74 },
        },
      },
    },
  );
  return z
    .object({
      places: z
        .array(
          z.object({
            id: z.string(),
            displayName: z.object({ text: z.string() }),
            formattedAddress: z.string().default(""),
          }),
        )
        .default([]),
    })
    .parse(raw)
    .places.map((p) => ({ id: p.id, name: p.displayName.text, address: p.formattedAddress }));
}
export async function getPlace(id: string) {
  const raw = await mapsRequest(
    `places/v1/places/${encodeURIComponent(id)}`,
    "id,displayName,formattedAddress,location,addressComponents",
  );
  const p = placeSchema.parse(raw);
  const state =
    p.addressComponents.find((c) => c.types.includes("administrative_area_level_1"))?.longText ??
    "";
  if (!inRegion(state))
    throw new Error("Choose a park or trailhead in Ohio, Pennsylvania or West Virginia.");
  return {
    park_name: p.displayName.text,
    place_id: p.id,
    address: p.formattedAddress,
    latitude: p.location.latitude,
    longitude: p.location.longitude,
    state,
  };
}
