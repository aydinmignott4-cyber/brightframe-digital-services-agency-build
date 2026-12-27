import "server-only";
import { siteUrl } from "./util";

export type Prospect = { ref: string; business: string; industry: string; city: string; phone: string; email: string; address: string };

/** Business types and the OpenStreetMap tags that describe them. */
export const BUSINESS_TYPES: Record<string, { label: string; tags: string[] }> = {
  food: { label: "Restaurants and cafes", tags: ['"amenity"~"^(restaurant|cafe|fast_food)$"'] },
  beauty: { label: "Hair and beauty", tags: ['"shop"~"^(hairdresser|beauty|cosmetics|massage|tattoo)$"'] },
  auto: { label: "Auto repair", tags: ['"shop"~"^(car_repair|tyres|car_parts)$"', '"amenity"="car_wash"'] },
  trades: { label: "Trades and home services", tags: ['"craft"'] },
  retail: { label: "Local shops", tags: ['"shop"~"^(clothes|florist|gift|bakery|jewelry|furniture|pet|butcher|boutique|shoes)$"'] },
  health: { label: "Dentists, vets and clinics", tags: ['"amenity"~"^(dentist|veterinary|clinic)$"'] },
  fitness: { label: "Gyms and studios", tags: ['"leisure"~"^(fitness_centre|dance|sports_centre)$"'] },
};

type OsmElement = { type: string; id: number; tags?: Record<string, string> };

/** Finds real businesses that have no website listed on OpenStreetMap (free, no account needed). */
export async function searchBusinesses(place: string, kind: string): Promise<{ results?: Prospect[]; error?: string; place?: string }> {
  const type = BUSINESS_TYPES[kind];
  if (!type) return { error: "Choose a business type." };
  const headers = { "User-Agent": `BrightframeDigital/1.0 (${siteUrl()})`, Accept: "application/json" };
  try {
    const geo = await fetch(`${process.env.NOMINATIM_BASE || "https://nominatim.openstreetmap.org"}/search?format=json&limit=1&q=${encodeURIComponent(place)}`, { headers, signal: AbortSignal.timeout(15_000) });
    if (!geo.ok) return { error: "The map service is busy. Wait a minute and try again." };
    const [hit] = (await geo.json()) as { display_name: string; boundingbox: [string, string, string, string] }[];
    if (!hit) return { error: "We couldn't find that place. Try adding the state, like \"Dayton, Ohio\"." };
    const [s, n, w, e] = hit.boundingbox.map(Number);
    if (n - s > 1.2 || e - w > 1.5) return { error: "That area is too large. Try a single town, city or neighborhood." };
    const none = '["name"][!"website"][!"contact:website"][!"url"][!"brand"]';
    const query = `[out:json][timeout:25];(${type.tags.map((t) => `nwr[${t}]${none}(${s},${w},${n},${e});`).join("")});out tags 150;`;
    const res = await fetch(process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter", {
      method: "POST", headers: { ...headers, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(query), signal: AbortSignal.timeout(35_000),
    });
    if (!res.ok) return { error: "The map service is busy. Wait a minute and try again." };
    const { elements } = (await res.json()) as { elements: OsmElement[] };
    const city = place.split(",")[0].trim().slice(0, 100);
    const results = elements.map(({ type: t, id, tags = {} }) => ({
      ref: `osm:${t}/${id}`, business: (tags.name ?? "").slice(0, 150),
      industry: (tags.craft ?? tags.shop ?? tags.amenity ?? tags.leisure ?? "").replace(/_/g, " ").slice(0, 100),
      city: (tags["addr:city"] ?? city).slice(0, 100), phone: (tags.phone ?? tags["contact:phone"] ?? "").slice(0, 60),
      email: (tags.email ?? tags["contact:email"] ?? "").slice(0, 200),
      address: [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ").slice(0, 300),
    })).filter((r) => r.business).sort((a, b) => Number(!!b.phone || !!b.email) - Number(!!a.phone || !!a.email));
    return { results, place: hit.display_name };
  } catch {
    return { error: "Couldn't reach the map service. Check your connection and try again." };
  }
}
