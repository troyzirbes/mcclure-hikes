CREATE TABLE public.hikes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, park_name text NOT NULL, place_id text NOT NULL, address text NOT NULL DEFAULT '', latitude double precision NOT NULL, longitude double precision NOT NULL, coordinates_at timestamptz NOT NULL DEFAULT now(), state text NOT NULL, hike_date date NOT NULL, attendees text[] NOT NULL DEFAULT '{}', trailheads text[] NOT NULL DEFAULT '{}', notes text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX hikes_user_date_idx ON public.hikes(user_id, hike_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hikes TO authenticated;
GRANT ALL ON public.hikes TO service_role;
ALTER TABLE public.hikes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own hikes" ON public.hikes FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Add own hikes" ON public.hikes FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Edit own hikes" ON public.hikes FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Delete own hikes" ON public.hikes FOR DELETE TO authenticated USING (user_id = (select auth.uid()));