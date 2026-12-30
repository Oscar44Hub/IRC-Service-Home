-- Cierra la puerta directa a la tabla `leads`.
--
-- Hasta ahora el navegador insertaba con la clave pública gracias a la
-- política "formulario publico puede insertar leads". Desde que el formulario
-- pasa por api/lead.js (Vercel), que comprueba el antispam de Cloudflare
-- Turnstile y escribe con la clave secreta, esa política solo serviría para
-- que un bot se saltara el antispam llamando a Supabase directamente.
--
-- EJECUTAR SOLO DESPUÉS de comprobar que el formulario funciona con la
-- versión nueva publicada (TURNSTILE_SECRET_KEY, SUPABASE_SECRET_KEY y
-- VITE_TURNSTILE_SITE_KEY ya puestas en Vercel). Si se ejecuta antes, la web
-- antigua deja de poder guardar solicitudes.
--
-- Se ejecuta en el SQL Editor del proyecto de Supabase de IRC Service.

drop policy if exists "formulario publico puede insertar leads" on public.leads;

-- RLS sigue activo y sin ninguna política para el rol anónimo: desde el
-- navegador no se puede leer, insertar, cambiar ni borrar nada. La clave
-- secreta que usa api/lead.js se salta RLS.
alter table public.leads enable row level security;
