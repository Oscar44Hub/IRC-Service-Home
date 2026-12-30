// Aviso por email de cada solicitud del formulario, con Resend.
//
// Lo llama api/lead.js justo después de guardar la solicitud en Supabase.
// El guion bajo del nombre hace que Vercel no lo publique como ruta.
//
// Variables de entorno (Vercel):
//   RESEND_API_KEY   SECRETA: clave de la API de Resend. Sin ella no se avisa
//                    (la solicitud se guarda igual).
//   AVISO_DESTINO    a quién avisar. Por defecto info@ircservice.es.
//   AVISO_REMITENTE  desde qué dirección. Por defecto la de pruebas de
//                    Resend, que solo puede enviar al email con el que se
//                    creó la cuenta de Resend. Con un dominio verificado en
//                    Resend, algo como "Web IRC Service <web@envios.dominio>".

const DESTINO_POR_DEFECTO = "info@ircservice.es";
const REMITENTE_POR_DEFECTO = "Web IRC Service <onboarding@resend.dev>";

/** Evita que un nombre con < o & rompa el HTML del correo. */
function escapar(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function fila(etiqueta, valor) {
  if (valor === null || valor === undefined || String(valor).trim() === "") return "";
  return `<tr>
    <td style="padding:6px 16px 6px 0;color:#666;white-space:nowrap;vertical-align:top">${etiqueta}</td>
    <td style="padding:6px 0;color:#111;white-space:pre-wrap"><strong>${escapar(valor)}</strong></td>
  </tr>`;
}

function cuerpo(lead) {
  // El aviso se lee casi siempre en el móvil: el botón llama con un toque.
  const tel = String(lead.telefono ?? "").replace(/[^\d+]/g, "");
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px">
  <h2 style="margin:0 0 4px;font-size:18px">Nueva solicitud de presupuesto</h2>
  <p style="margin:0 0 20px;color:#666;font-size:14px">Entrada desde el formulario de la web.</p>
  <table style="border-collapse:collapse;font-size:14px;width:100%">
    ${fila("Nombre", lead.nombre)}
    ${fila("Teléfono", lead.telefono)}
    ${fila("Email", lead.email)}
    ${fila("Tipo de reforma", lead.tipo_reforma)}
    ${fila("Superficie", lead.superficie)}
    ${fila("Mensaje", lead.mensaje)}
  </table>
  ${
    tel
      ? `<p style="margin:24px 0 0"><a href="tel:${tel}" style="background:#111;color:#fff;text-decoration:none;padding:10px 18px;display:inline-block;font-size:14px">Llamar a ${escapar(lead.nombre)}</a></p>`
      : ""
  }
</div>`;
}

function texto(lead) {
  return [
    "Nueva solicitud de presupuesto desde la web.",
    "",
    `Nombre: ${lead.nombre ?? ""}`,
    `Teléfono: ${lead.telefono ?? ""}`,
    lead.email && `Email: ${lead.email}`,
    lead.tipo_reforma && `Tipo de reforma: ${lead.tipo_reforma}`,
    lead.superficie && `Superficie: ${lead.superficie}`,
    lead.mensaje && `Mensaje: ${lead.mensaje}`,
  ]
    .filter((l) => l !== null && l !== undefined && l !== false)
    .join("\n");
}

/**
 * Envía el aviso. Nunca lanza: si falla, lo deja en los logs de Vercel y
 * devuelve false. La solicitud ya está guardada, así que no se pierde nada.
 */
export async function enviarAviso(lead) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("[aviso] Sin RESEND_API_KEY: la solicitud se guarda pero no se avisa por email.");
    return false;
  }
  const destino = process.env.AVISO_DESTINO || DESTINO_POR_DEFECTO;
  const remitente = process.env.AVISO_REMITENTE || REMITENTE_POR_DEFECTO;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: remitente,
        to: destino.split(",").map((d) => d.trim()).filter(Boolean),
        // Responder al correo contesta directamente al cliente, si lo dejó.
        ...(lead.email ? { reply_to: lead.email } : {}),
        subject: `Nuevo presupuesto: ${lead.nombre} · ${lead.telefono}`,
        html: cuerpo(lead),
        text: texto(lead),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`[aviso] Resend respondió ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[aviso] No se pudo enviar el email:", err);
    return false;
  }
}
