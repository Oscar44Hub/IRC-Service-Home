import { useQuery } from "@tanstack/react-query";

export interface GoogleReview {
  rating: number | null;
  text: string;
  author: string;
  authorUrl: string | null;
  authorPhoto: string | null;
  when: string;
  publishTime: string | null;
}

export interface GoogleReviewsData {
  rating: number | null;
  total: number | null;
  mapsUrl: string | null;
  reviews: GoogleReview[];
}

// Enlace a la ficha mientras no llegan los datos (o si Google no responde).
export const GOOGLE_MAPS_FALLBACK =
  "https://www.google.com/maps/search/?api=1&query=IRC+Service+Torrej%C3%B3n+de+Ardoz";

async function fetchGoogleReviews(): Promise<GoogleReviewsData | null> {
  const res = await fetch("/api/reviews");
  if (!res.ok) return null;
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) return null;
  const data = (await res.json()) as GoogleReviewsData;
  return typeof data.rating === "number" ? data : null;
}

/** Datos reales de la ficha de Google. Hero y Reviews comparten la misma petición. */
export function useGoogleReviews() {
  return useQuery({
    queryKey: ["google-reviews"],
    queryFn: fetchGoogleReviews,
    staleTime: Infinity,
    retry: false,
  });
}

export function formatRating(n: number) {
  return n.toFixed(1).replace(".", ",");
}
