import { createClient } from '@supabase/supabase-js';

const configuredUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const configuredAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';
const hasPlaceholder = /YOUR_PROJECT_REF|your-project-id/i.test(configuredUrl)
  || /YOUR_SUPABASE_ANON_KEY|your-anon-key/i.test(configuredAnonKey);
const hasValidUrl = (() => {
  try {
    const url = new URL(configuredUrl);
    return ['https:', 'http:'].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
})();
const configured = hasValidUrl && configuredAnonKey.length > 0 && !hasPlaceholder;

export const supabase = createClient(
  configured ? configuredUrl : 'https://placeholder.supabase.co',
  configured ? configuredAnonKey : 'not-configured',
);

export const isSupabaseConfigured = () => {
  return configured;
};
