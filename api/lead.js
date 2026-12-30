// Función de Vercel: recibe el formulario de presupuesto, comprueba el
// antispam de Cloudflare Turnstile y, solo si es una persona, guarda la
// solicitud en la tabla `leads` de Supabase.
//
// Variables de entorno (Vercel → Settings → Environment Variables), todas
// secretas salvo la URL, y NINGUNA con prefijo VITE_:
//   TURNSTILE_SECRET_KEY  clave secreta del widget de Turnstile (Cloudflare)
//   SUPABASE_SECRET_KEY   clave secreta de Supabase (sb_secret_...)
//   SUPABASE_URL          URL del proyecto (si falta, se usa VITE_SUPABASE_URL)
//   RESEND_API_KEY        (y opcionales AVISO_DESTINO, AVISO_REMITENTE) para el
//                         aviso por email: ver api/_aviso.js
//
// El navegador ya no escribe en Supabase: la tabla solo admite inserciones
// desde aquí (ver supabase/002-solo-servidor-inserta.sql). Así nadie puede
// saltarse el antispam llamando a Supabase directamente.

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { enviarAviso } from "./_aviso.js";

const MAX_BYTES = 16 * 1024;

const schema = z.object({
  nombre: z.string().trim().min(2).max(100),
  telefono: z.string().trim().min(6).max(30),
  email: z.string().trim().email().max(255).optional().or(z.literal("")),
  tipo_reforma: z.string().trim().max(60).optional(),
  superficie: z.string().trim().max(30).optional(),
  mensaje: z.string().trim().max(2000).optional(),
  consent: z.literal(true),
  token: z.string().min(1).max(4096),
});

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function vacioANull(v) {
  return v && v.trim() !== "" ? v.trim() : null;
}

async function verificarTurnstile(secret, token, ip) {
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return { success: false, "error-codes": [`http-${res.status}`] };
  return res.json();
}

export async function POST(request) {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ error: "formato" }, 415);
  }

  const texto = await request.text();
  if (texto.length > MAX_BYTES) return json({ error: "demasiado-grande" }, 413);

  let body;
  try {
    body = JSON.parse(texto);
  } catch {
    return json({ error: "formato" }, 400);
  }

  // Campo trampa: invisible para las personas, los bots lo rellenan.
  // Se responde como si todo hubiera ido bien para no darles pistas.
  if (typeof body?.website === "string" && body.website.trim() !== "") {
    return json({ ok: true }, 200);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ error: "datos" }, 400);
  const datos = parsed.data;

  const secret = process.env.TURNSTILE_SECRET_KEY;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !url || !key) {
    const faltan = [
      !secret && "TURNSTILE_SECRET_KEY",
      !url && "SUPABASE_URL",
      !key && "SUPABASE_SECRET_KEY",
    ].filter(Boolean);
    console.error("[lead] Faltan variables de entorno:", faltan.join(", "));
    return json({ error: "no-configurado" }, 503);
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || undefined;

  let verificacion;
  try {
    verificacion = await verificarTurnstile(secret, datos.token, ip);
  } catch (err) {
    console.error("[lead] No se pudo contactar con Turnstile:", err);
    return json({ error: "antispam-no-disponible" }, 502);
  }
  if (!verificacion.success || (verificacion.action && verificacion.action !== "lead")) {
    console.warn("[lead] Turnstile rechazó la petición:", verificacion["error-codes"] ?? []);
    return json({ error: "antispam" }, 403);
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const lead = {
    nombre: datos.nombre,
    telefono: datos.telefono,
    email: vacioANull(datos.email),
    tipo_reforma: vacioANull(datos.tipo_reforma),
    superficie: vacioANull(datos.superficie),
    mensaje: vacioANull(datos.mensaje),
  };

  const { error } = await supabase.from("leads").insert(lead);

  if (error) {
    // El detalle se queda en los logs de Vercel; al navegador, un error genérico.
    console.error("[lead] Supabase rechazó la inserción:", error.message);
    return json({ error: "guardar" }, 500);
  }

  // Aviso por email a IRC. Si falla, la solicitud ya está guardada.
  await enviarAviso(lead);

  return json({ ok: true }, 201);
}
