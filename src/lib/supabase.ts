import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://lyukaeedggquvufdrwlt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx5dWthZWVkZ2dxdXZ1ZmRyd2x0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwNzE2MDAsImV4cCI6MjExMDY0NzYwMH0.Zt8Z096mG8jC0qnUT7wZ7nTveNQsCXMDSM32FIyrpyo';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
