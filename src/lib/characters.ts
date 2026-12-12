import zade from "@/assets/characters/zade.webp.asset.json";
import josh from "@/assets/characters/josh.webp.asset.json";
import carlos from "@/assets/characters/carlos.webp.asset.json";
import troy from "@/assets/characters/troy.webp.asset.json";
import athena from "@/assets/characters/athena.webp.asset.json";
import nyx from "@/assets/characters/nyx.webp.asset.json";
// Painted portraits for the household and their dogs, matched by first name.
const portraits: Record<string, string> = {
  zade: zade.url,
  josh: josh.url,
  carlos: carlos.url,
  troy: troy.url,
  athena: athena.url,
  nyx: nyx.url,
};
export function portraitFor(name: string): string | undefined {
  return portraits[name.trim().toLowerCase()];
}
