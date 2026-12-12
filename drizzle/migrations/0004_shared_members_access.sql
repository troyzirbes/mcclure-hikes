CREATE TABLE public.members (
  email text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%'),
  name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.members TO service_role;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

INSERT INTO public.members (email, name) VALUES
  ('kachusik@gmail.com', 'Carlos'),
  ('zadok.taylor@gmail.com', 'Zade'),
  ('joshuaswan84@gmail.com', 'Josh'),
  ('troyzirbes@gmail.com', 'Troy');

CREATE OR REPLACE FUNCTION public.is_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members m
    WHERE m.email = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;
REVOKE ALL ON FUNCTION public.is_member() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_member() TO authenticated, service_role;

DROP POLICY "Read own hikes" ON public.hikes;
DROP POLICY "Add own hikes" ON public.hikes;
DROP POLICY "Edit own hikes" ON public.hikes;
DROP POLICY "Delete own hikes" ON public.hikes;
CREATE POLICY "Members read hikes" ON public.hikes FOR SELECT TO authenticated USING ((SELECT public.is_member()));
CREATE POLICY "Members add hikes" ON public.hikes FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_member()) AND user_id = (SELECT auth.uid()));
CREATE POLICY "Members edit hikes" ON public.hikes FOR UPDATE TO authenticated
  USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));
CREATE POLICY "Members delete hikes" ON public.hikes FOR DELETE TO authenticated USING ((SELECT public.is_member()));

DROP POLICY "View own hike photos" ON public.hike_photos;
DROP POLICY "Add own hike photos" ON public.hike_photos;
DROP POLICY "Remove own hike photos" ON public.hike_photos;
CREATE POLICY "Members view hike photos" ON public.hike_photos FOR SELECT TO authenticated USING ((SELECT public.is_member()));
CREATE POLICY "Members add hike photos" ON public.hike_photos FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT public.is_member())
    AND user_id = (SELECT auth.uid())
    AND storage_path LIKE ((SELECT auth.uid())::text || '/' || hike_id::text || '/%')
  );
CREATE POLICY "Members remove hike photos" ON public.hike_photos FOR DELETE TO authenticated USING ((SELECT public.is_member()));

DROP POLICY "View own hiking images" ON storage.objects;
DROP POLICY "Upload images to own hikes" ON storage.objects;
DROP POLICY "Remove own hiking images" ON storage.objects;
CREATE POLICY "Members view hiking images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hike-photos' AND (SELECT public.is_member()));
CREATE POLICY "Members upload hiking images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'hike-photos'
    AND (SELECT public.is_member())
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND (storage.foldername(name))[2] IN (SELECT id::text FROM public.hikes)
  );
CREATE POLICY "Members remove hiking images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'hike-photos' AND (SELECT public.is_member()));