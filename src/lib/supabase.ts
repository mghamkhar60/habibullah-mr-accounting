import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://lyukaeedggquvufdrwlt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ubN-CKOiTHQk0A1lYRx1_Wg_457kK0HU';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
