import { createClient } from "@supabase/supabase-js";

// Estos dos valores son públicos (la clave "publishable" está hecha para ir en el navegador).
// La seguridad de los datos la ponen las reglas RLS de la base de datos.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lzifnsbqnijgyijginuq.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_xZmIHZ33qwvf4Pg_ixN21A_ur3sZuCJ";

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export const FOTOS_BUCKET = "productos";

export function urlFoto(ruta: string | null | undefined) {
  if (!ruta) return null;
  return supabase.storage.from(FOTOS_BUCKET).getPublicUrl(ruta).data.publicUrl;
}
