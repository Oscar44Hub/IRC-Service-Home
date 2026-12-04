// Función de Vercel: devuelve la nota, el número de reseñas y las últimas
// reseñas de la ficha de Google de IRC Service.
//
// Variables de entorno (Vercel → Settings → Environment Variables):
//   GOOGLE_PLACES_API_KEY  clave de Google Cloud con "Places API (New)" activada.
//                          Es secreta: nunca con prefijo VITE_.
//   GOOGLE_PLACE_ID        identificador de la ficha (opcional, hay uno por defecto).
//
// La respuesta se guarda 24 h en la caché de Vercel, así que Google se consulta
// como mucho unas pocas veces al día, no una vez por visita.

const PLACE_ID_POR_DEFECTO = "ChIJ-wu9DTBgNw0RzLNzb_-yD-g";
const CAMPOS = "rating,userRatingCount,googleMapsUri,reviews";

function json(body, status, cache) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cache,
    },
  });
}

export async function GET() {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID || PLACE_ID_POR_DEFECTO;

  if (!key) {
    return json({ error: "no-configurado" }, 503, "no-store");
  }

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=es`,
      {
        headers: {
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": CAMPOS,
        },
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!res.ok) {
      // El detalle se queda en los logs de Vercel, no se envía al navegador.
      console.error("[reviews] Google respondió", res.status, await res.text());
      return json({ error: "google" }, 502, "public, s-maxage=600");
    }

    const data = await res.json();

    // Solo se envía al navegador lo que la web necesita.
    const reviews = (data.reviews ?? []).map((r) => ({
      rating: r.rating ?? null,
      text: r.text?.text ?? r.originalText?.text ?? "",
      author: r.authorAttribution?.displayName ?? "Cliente de Google",
      authorUrl: r.authorAttribution?.uri ?? null,
      authorPhoto: r.authorAttribution?.photoUri ?? null,
      when: r.relativePublishTimeDescription ?? "",
      publishTime: r.publishTime ?? null,
    }));

    return json(
      {
        rating: data.rating ?? null,
        total: data.userRatingCount ?? null,
        mapsUrl: data.googleMapsUri ?? null,
        reviews,
      },
      200,
      "public, s-maxage=86400, stale-while-revalidate=86400",
    );
  } catch (err) {
    console.error("[reviews] Error consultando Google:", err);
    return json({ error: "google" }, 502, "public, s-maxage=600");
  }
}
