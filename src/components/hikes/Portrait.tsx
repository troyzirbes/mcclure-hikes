import { portraitFor } from "@/lib/characters";
// A painted portrait for household members and dogs; an initial for everyone else.
export default function Portrait({ name }: { name: string }) {
  const url = portraitFor(name);
  return url ? (
    <img className="portrait" src={url} alt="" width={64} height={64} loading="lazy" />
  ) : (
    <i className="portrait">{name.charAt(0)}</i>
  );
}
