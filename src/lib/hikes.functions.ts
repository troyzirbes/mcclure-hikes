import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { hikeInput } from './hikes';
export const findPlaces = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({query:z.string().trim().min(3).max(160)})).handler(async ({data}) => {
 const {searchPlaces}=await import('./places.server'); return searchPlaces(data.query);
});
export const listHikes = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async ({context}) => {
 const {data,error}=await context.supabase.from('hikes').select('*').order('hike_date',{ascending:false}).limit(1000);
 if(error) throw new Error('Your hikes could not be loaded. Please try again.');
 // Google permits storing coordinates for at most 30 days. Hide expired pins until refreshed on save.
 return data.map(h => ({...h, coordinates_at:h.coordinates_at}));
});
export const saveHike = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(hikeInput).handler(async ({data,context}) => {
 const {getPlace}=await import('./places.server'); const place=await getPlace(data.placeId);
 const values={...place,user_id:context.userId,hike_date:data.date,attendees:data.attendees,trailheads:data.trailheads,notes:data.notes,coordinates_at:new Date().toISOString()};
 const query=data.id ? context.supabase.from('hikes').update(values).eq('id',data.id) : context.supabase.from('hikes').insert(values);
 const {data:record,error}=await query.select().single();
 if(error) throw new Error('This hike could not be saved. Please try again.'); return record;
});
export const removeHike=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async ({data,context}) => {
 const {error}=await context.supabase.from('hikes').delete().eq('id',data.id); if(error) throw new Error('This hike could not be removed.'); return {ok:true};
});
