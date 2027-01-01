import { supabase } from './supabase';
import type { AppState } from '../types';

export async function loadCloudState(userId: string): Promise<AppState | null> {
  const { data, error } = await supabase.from('user_records').select('data').eq('user_id', userId).eq('id', 'mr_app_state_v1').maybeSingle();
  if (error) throw error;
  if (!data?.data || typeof data.data !== 'object') return null;
  return data.data as AppState;
}

export async function saveCloudState(userId: string, state: AppState): Promise<void> {
  const { error } = await supabase.from('user_records').upsert({ user_id: userId, id: 'mr_app_state_v1', data: state, updated_at: new Date().toISOString() }, { onConflict: 'user_id,id' });
  if (error) throw error;
}
