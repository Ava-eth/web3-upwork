// Server-side Supabase client with service role key - bypasses RLS.
// Use this for admin operations in server functions and server routes only.
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const CANONICAL_SUPABASE_URL = "https://ugdeiztjsdtddzjaxlkt.supabase.co";
const CANONICAL_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnZGVpenRqc2R0ZGR6amF4bGt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2MzQ4ODksImV4cCI6MjEwMDIxMDg4OX0.deEzZNLDPGnAMkT57ZUwjMH4jPP1S54NF9cinmsDmMk";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function createSupabaseAdminClient() {
  const env = typeof process !== 'undefined' ? process.env : (typeof import.meta !== 'undefined' ? (import.meta as any).env : {});

  const SUPABASE_URL =
    env?.SUPABASE_URL ||
    env?.VITE_SUPABASE_URL ||
    CANONICAL_SUPABASE_URL;

  const SUPABASE_SERVICE_ROLE_KEY =
    env?.SUPABASE_SERVICE_ROLE_KEY ||
    env?.SUPABASE_PUBLISHABLE_KEY ||
    env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env?.SUPABASE_ANON_KEY ||
    env?.VITE_SUPABASE_ANON_KEY ||
    CANONICAL_SUPABASE_KEY;

  return createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_SERVICE_ROLE_KEY),
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

let _supabaseAdmin: ReturnType<typeof createSupabaseAdminClient> | undefined;

export const supabaseAdmin = new Proxy({} as ReturnType<typeof createSupabaseAdminClient>, {
  get(_, prop, receiver) {
    if (!_supabaseAdmin) _supabaseAdmin = createSupabaseAdminClient();
    return Reflect.get(_supabaseAdmin, prop, receiver);
  },
});
