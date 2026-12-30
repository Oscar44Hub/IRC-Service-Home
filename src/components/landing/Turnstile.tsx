/// <reference types="vite/client" />
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

/**
 * Antispam de Cloudflare Turnstile para el formulario de presupuesto.
 *
 * Casi siempre es invisible: solo aparece una casilla si Cloudflare tiene
 * dudas. El token que genera se comprueba en el servidor (api/lead.js); sin
 * esa comprobación no serviría de nada.
 *
 * La clave del sitio es pública: VITE_TURNSTILE_SITE_KEY en Vercel.
 */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "").trim();

let cargando: Promise<TurnstileApi> | null = null;

function cargarScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!cargando) {
    cargando = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SRC;
      s.async = true;
      s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
      s.onerror = () => {
        cargando = null;
        reject(new Error("No se pudo cargar Turnstile"));
      };
      document.head.appendChild(s);
    });
  }
  return cargando;
}

export type TurnstileHandle = { reset: () => void };

export const Turnstile = forwardRef<TurnstileHandle, { onToken: (token: string | null) => void }>(
  function Turnstile({ onToken }, ref) {
    const contenedor = useRef<HTMLDivElement>(null);
    const widgetId = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);
    onTokenRef.current = onToken;

    useImperativeHandle(ref, () => ({
      reset: () => {
        onTokenRef.current(null);
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      },
    }));

    useEffect(() => {
      if (!TURNSTILE_SITE_KEY) {
        // eslint-disable-next-line no-console
        console.error("[turnstile] Falta VITE_TURNSTILE_SITE_KEY. El formulario no podrá enviarse.");
        return;
      }
      let cancelado = false;
      cargarScript()
        .then((api) => {
          if (cancelado || !contenedor.current) return;
          widgetId.current = api.render(contenedor.current, {
            sitekey: TURNSTILE_SITE_KEY,
            action: "lead",
            language: "es",
            appearance: "interaction-only",
            "refresh-expired": "auto",
            callback: (t: string) => onTokenRef.current(t),
            "expired-callback": () => onTokenRef.current(null),
            "error-callback": () => onTokenRef.current(null),
          });
        })
        .catch((e) => {
          // eslint-disable-next-line no-console
          console.error("[turnstile]", e);
        });
      return () => {
        cancelado = true;
        if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      };
    }, []);

    return <div ref={contenedor} />;
  },
);
