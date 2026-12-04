import { Star } from "lucide-react";
import { formatRating, GOOGLE_MAPS_FALLBACK, useGoogleReviews } from "@/lib/googleReviews";

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <div className="flex" aria-label={`${value} de 5 estrellas`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${className} ${i < full ? "fill-yellow-400 text-yellow-400" : "text-hairline"}`}
        />
      ))}
    </div>
  );
}

export default function Reviews() {
  const { data } = useGoogleReviews();
  const mapsUrl = data?.mapsUrl ?? GOOGLE_MAPS_FALLBACK;

  const reviews = (data?.reviews ?? [])
    .filter((r) => (r.rating ?? 0) >= 4 && r.text.trim().length > 0)
    .sort((a, b) => (b.publishTime ?? "").localeCompare(a.publishTime ?? ""));

  const hasData = data && data.rating !== null && data.total;

  return (
    <section id="opiniones" className="py-24 md:py-32">
      <div className="container-edge">
        <div className="grid lg:grid-cols-12 gap-10 mb-14">
          <div className="lg:col-span-5">
            <div className="eyebrow mb-4">Opiniones</div>
            <h2 className="font-display text-3xl md:text-5xl leading-tight">
              {hasData
                ? `${formatRating(data.rating!)}/5 sobre ${data.total} reseñas en Google.`
                : "Lo que dicen nuestros clientes en Google."}
            </h2>
          </div>
          <div className="lg:col-span-7 lg:pt-4">
            <p className="text-lg text-muted-foreground leading-relaxed">
              Familias y propietarios que ya han confiado en IRC Service para reformar su hogar o
              local en Madrid. Sus opiniones, tal cual las publican en Google.
            </p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-3 border border-hairline px-4 py-2 hover:border-foreground transition-colors"
            >
              {hasData && <Stars value={data.rating!} />}
              <span className="text-sm text-muted-foreground">Ver todas las reseñas en Google</span>
            </a>
          </div>
        </div>

        {reviews.length > 0 && (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-hairline border border-hairline">
              {reviews.map((r, i) => (
                <figure key={i} className="bg-background p-7 flex flex-col gap-5">
                  <Stars value={r.rating ?? 5} />
                  <blockquote className="text-base leading-relaxed text-foreground/90 line-clamp-[10]">
                    &ldquo;{r.text}&rdquo;
                  </blockquote>
                  <figcaption className="mt-auto pt-4 border-t border-hairline flex items-center gap-3">
                    {r.authorPhoto && (
                      <img
                        src={r.authorPhoto}
                        alt=""
                        width={32}
                        height={32}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 rounded-full"
                      />
                    )}
                    <div>
                      {r.authorUrl ? (
                        <a
                          href={r.authorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium hover:underline"
                        >
                          {r.author}
                        </a>
                      ) : (
                        <div className="text-sm font-medium">{r.author}</div>
                      )}
                      {r.when && <div className="text-xs text-muted-foreground">{r.when}</div>}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Reseñas obtenidas de Google.</p>
          </>
        )}
      </div>
    </section>
  );
}
