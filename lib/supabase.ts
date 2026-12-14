import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null = null;

/** Cliente do navegador com a chave pública. As regras de acesso ficam no banco (RLS + função cainao_cadastrar). */
export function supabase(): SupabaseClient {
  if (!cliente) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !chave) throw new Error("Supabase não configurado (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).");
    cliente = createClient(url, chave, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "cainao-adm" } });
  }
  return cliente;
}
