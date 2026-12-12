CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE OR REPLACE FUNCTION public.clear_expired_hike_coordinates() RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ UPDATE public.hikes SET latitude = 0, longitude = 0, coordinates_at = '1970-01-01'::timestamptz WHERE coordinates_at < now() - interval '29 days' AND coordinates_at > '1970-01-02'::timestamptz; $$;
REVOKE ALL ON FUNCTION public.clear_expired_hike_coordinates() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clear_expired_hike_coordinates() TO service_role;
SELECT cron.schedule('clear-expired-hike-coordinates', '15 3 * * *', 'SELECT public.clear_expired_hike_coordinates()');