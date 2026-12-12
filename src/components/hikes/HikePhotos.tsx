import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Upload, Trash2, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "./session";
import { validatePhoto } from "@/lib/hike-photos";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
export default function HikePhotos({ hikeId, park }: { hikeId: string; park: string }) {
  const { user } = useSession();
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [caption, setCaption] = useState("");
  const [selected, setSelected] = useState<{ url: string; caption: string } | null>(null);
  const [confirm, setConfirm] = useState("");
  const photos = useQuery({
    queryKey: ["hike-photos", hikeId, user?.id],
    enabled: !!user,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hike_photos")
        .select("*")
        .eq("hike_id", hikeId)
        .order("created_at");
      if (error) throw new Error("Photos could not be loaded.");
      return Promise.all(
        data.map(async (p) => {
          const { data: signed, error } = await supabase.storage
            .from("hike-photos")
            .createSignedUrl(p.storage_path, 3600);
          if (error) throw new Error("Photos could not be opened.");
          return { ...p, url: signed.signedUrl };
        }),
      );
    },
  });
  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      if (!user) throw new Error("Sign in before adding photos.");
      for (const file of files) {
        const error = validatePhoto(file);
        if (error) throw new Error(`${file.name}: ${error}`);
      }
      let count = 0;
      for (const file of files) {
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `${user.id}/${hikeId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("hike-photos")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (error)
          throw new Error(
            `${count ? `${count} photo(s) saved. ` : ""}The next photo could not be uploaded. Please try again.`,
          );
        const { error: recordError } = await supabase
          .from("hike_photos")
          .insert({
            hike_id: hikeId,
            user_id: user.id,
            storage_path: path,
            caption: caption.trim(),
          });
        if (recordError) {
          await supabase.storage.from("hike-photos").remove([path]);
          throw new Error("The photo could not be attached to this hike. Please try again.");
        }
        count++;
      }
      return count;
    },
    onSuccess: (count) => {
      setMessage(`${count} ${count === 1 ? "photo" : "photos"} added to this hike.`);
      setCaption("");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["hike-photos", hikeId] }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const p = photos.data?.find((p) => p.id === id);
      if (!p) throw new Error("Photo not found.");
      const { error } = await supabase.storage.from("hike-photos").remove([p.storage_path]);
      if (error) throw new Error("Photo could not be removed.");
      const { error: rowError } = await supabase.from("hike_photos").delete().eq("id", id);
      if (rowError) throw new Error("Photo record could not be removed. Please try again.");
    },
    onSuccess: () => {
      setConfirm("");
      setMessage("Photo removed.");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["hike-photos", hikeId] }),
  });
  return (
    <section className="detail-section photo-section">
      <h4>
        <Camera size={16} />
        PHOTOS FROM THE TRAIL
      </h4>
      {photos.isPending ? (
        <p>Gathering photos…</p>
      ) : photos.error ? (
        <p role="alert" className="form-error">
          {photos.error.message}
        </p>
      ) : photos.data?.length ? (
        <div className="photo-grid">
          {photos.data.map((p) => (
            <div className="photo-tile" key={p.id}>
              <button
                className="photo-open"
                aria-label={`Open photo: ${p.caption || park}`}
                onClick={() => setSelected(p)}
              >
                <img
                  src={p.url}
                  width={300}
                  height={300}
                  loading="lazy"
                  alt={p.caption || `Hike at ${park}`}
                />
              </button>
              <button
                className="photo-remove"
                aria-label={`Remove photo: ${p.caption || park}`}
                onClick={() => setConfirm(p.id)}
              >
                <Trash2 size={13} />
              </button>
              {p.caption && <p>{p.caption}</p>}
            </div>
          ))}
        </div>
      ) : (
        <div className="photo-empty">
          <Camera size={23} strokeWidth={1.3} />
          <p>No photos yet. Bring the trail memories home.</p>
        </div>
      )}
      <label htmlFor="photo-caption" className="photo-label">
        Photo caption <span>(optional)</span>
      </label>
      <input
        id="photo-caption"
        className="photo-caption"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={300}
        placeholder="A view worth remembering…"
      />
      <label className={`photo-upload ${upload.isPending ? "upload-busy" : ""}`}>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-label="Upload hike photos"
          disabled={upload.isPending || remove.isPending}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            setMessage("");
            upload.reset();
            if (files.length) upload.mutate(files);
            e.target.value = "";
          }}
        />
        {upload.isPending ? <LoaderCircle className="spin" size={17} /> : <Upload size={17} />}
        <span>{upload.isPending ? "Uploading photos…" : "Add hike photos"}</span>
      </label>
      <p className="field-help">JPEG, PNG or WebP · up to 10 MB each · visible only to household members</p>
      {message && (
        <p role="status" className="photo-status">
          {message}
        </p>
      )}
      {upload.error && (
        <p role="alert" className="form-error">
          {upload.error.message}
        </p>
      )}
      {remove.error && (
        <p role="alert" className="form-error">
          {remove.error.message}
        </p>
      )}
      {confirm && (
        <div className="delete-confirm">
          <p>Remove this photo from the hike?</p>
          <button
            className="danger"
            disabled={remove.isPending}
            onClick={() => remove.mutate(confirm)}
          >
            Yes, remove photo
          </button>
          <button onClick={() => setConfirm("")}>Keep photo</button>
        </div>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="photo-dialog">
          <DialogTitle>{selected?.caption || `A memory from ${park}`}</DialogTitle>
          {selected && (
            <img
              src={selected.url}
              width={1200}
              height={900}
              alt={selected.caption || `Hike at ${park}`}
              fetchPriority="high"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
