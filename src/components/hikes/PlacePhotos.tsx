import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "./session";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/** Slim, sideways-scrolling strip of every photo from all visits to one location. */
export default function PlacePhotos({ hikeIds, park }: { hikeIds: string[]; park: string }) {
  const { user } = useSession();
  const [open, setOpen] = useState<{ url: string; caption: string } | null>(null);
  const ids = [...hikeIds].sort();
  const photos = useQuery({
    queryKey: ["hike-photos", "place", ids.join(","), user?.id],
    enabled: !!user && ids.length > 0,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hike_photos")
        .select("id, storage_path, caption, created_at")
        .in("hike_id", ids)
        .order("created_at", { ascending: false });
      if (error) throw new Error("Photos could not be loaded.");
      if (!data.length) return [];
      const { data: signed, error: signError } = await supabase.storage
        .from("hike-photos")
        .createSignedUrls(
          data.map((p) => p.storage_path),
          3600,
        );
      if (signError) throw new Error("Photos could not be opened.");
      return data.flatMap((p, i) => {
        const url = signed[i]?.signedUrl;
        return url ? [{ id: p.id, caption: p.caption, url }] : [];
      });
    },
  });
  if (photos.error)
    return (
      <p className="place-photos-note" role="alert">
        Photos couldn’t be loaded.
      </p>
    );
  if (!photos.data?.length)
    return (
      <p className="place-photos-note">
        {photos.isPending ? "Loading photos…" : "No photos here yet — open a visit to add some."}
      </p>
    );
  return (
    <>
      <div className="place-photos" role="list" aria-label={`Photos from ${park}`} tabIndex={0}>
        {photos.data.map((p) => (
          <button
            role="listitem"
            key={p.id}
            aria-label={p.caption ? `Open photo: ${p.caption}` : "Open photo"}
            onClick={() => setOpen({ url: p.url, caption: p.caption })}
          >
            <img src={p.url} alt={p.caption || `Photo from ${park}`} loading="lazy" />
          </button>
        ))}
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="photo-dialog">
          <DialogTitle>{open?.caption || park}</DialogTitle>
          {open && <img src={open.url} alt={open.caption || `Photo from ${park}`} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
