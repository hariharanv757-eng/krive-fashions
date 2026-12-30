import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {localDb} from './localDb';
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const PREVIEW=!(url&&key);
export const db:SupabaseClient=PREVIEW?localDb as unknown as SupabaseClient:createClient(url,key);
