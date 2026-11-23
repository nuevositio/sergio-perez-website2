import type { Chequeo, ChequeoVista } from "./schema";

/** Lo que se ve gratis: el puntaje total y el primer párrafo del diagnóstico. */
export function ChequeoResumen({ vista, minimo }: { vista: ChequeoVista; minimo?: string | null }) {
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr]">
      <div>
        <p className="font-serif text-6xl tabular-nums text-zinc-900">
          {vista.total}
          <span className="text-xl text-zinc-400"> / {vista.maximo}</span>
        </p>
        {minimo ? <p className="text-sm text-zinc-500">Mínimo: {minimo}.</p> : null}
      </div>
      <p className="text-zinc-600">{vista.resumen}</p>
    </div>
  );
}

/**
 * El resto del chequeo, cerrado hasta el pago. Solo se nombra lo que hay adentro:
 * el contenido no llega al navegador.
 */
export function ChequeoBloqueado({ vista }: { vista: ChequeoVista }) {
  const { criterios, admisibilidad, refuerzos, documentos } = vista.ocultos;
  const items = [
    criterios ? `Puntaje y comentario de cada uno de los ${criterios} criterios del jurado` : null,
    admisibilidad ? `¿Podés postular? Revisión de ${admisibilidad} requisitos de las bases` : null,
    refuerzos ? `Las ${refuerzos === 3 ? "tres" : refuerzos} cosas que más puntos te pueden sumar` : null,
    documentos ? `Los ${documentos} documentos que todavía te faltan` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="grid overflow-hidden rounded-xl border border-zinc-200 bg-[#f8f7f4]">
      <div aria-hidden className="grid gap-3 p-5 opacity-60 blur-[3px] select-none [grid-area:1/1]">
        {[92, 70, 84, 58, 76, 64].map((w, i) => (
          <div key={i} className="grid gap-1.5">
            <div className="h-3 rounded bg-zinc-300" style={{ width: `${w * 0.5}%` }} />
            <div className="h-2 rounded-full bg-zinc-200" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
      <div className="relative z-10 flex items-center justify-center bg-white/55 p-4 [grid-area:1/1]">
        <div className="grid max-w-md gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            El chequeo completo incluye
          </p>
          <ul className="grid gap-1.5 text-sm text-zinc-600">
            {items.map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden className="text-zinc-400">·</span>
                {t}
              </li>
            ))}
          </ul>
          <p className="text-sm text-zinc-500">Se desbloquea con cualquiera de los dos planes, junto con tu proyecto escrito.</p>
        </div>
      </div>
    </div>
  );
}

/** El chequeo entero, para quien ya pagó. */
export function ChequeoCompleto({ chequeo, minimo }: { chequeo: Chequeo; minimo?: string | null }) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Puntaje estimado según la grilla del jurado</p>
        {chequeo.criterios.map((k) => {
          const pct = k.maximo ? Math.round((k.estimado / k.maximo) * 100) : 0;
          return (
            <div key={k.nombre} className="grid gap-1">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-zinc-800">{k.nombre}</span>
                <span className="tabular-nums text-zinc-500">
                  {k.estimado} / {k.maximo}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                <div className={`h-full rounded-full ${pct < 65 ? "bg-amber-500" : "bg-zinc-900"}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-sm text-zinc-500">{k.comentario}</p>
            </div>
          );
        })}
        {minimo ? <p className="text-sm font-semibold text-[#7a4a22]">Mínimo para ser seleccionable: {minimo}.</p> : null}
      </div>

      {chequeo.admisibilidad.length ? (
        <div className="grid gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">¿Podés postular?</p>
          <ul className="grid gap-2">
            {chequeo.admisibilidad.map((a, j) => (
              <li key={j} className="flex gap-3 text-sm text-zinc-700">
                <span
                  aria-label={a.estado}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    a.estado === "ok"
                      ? "bg-emerald-50 text-emerald-700"
                      : a.estado === "atencion"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                  }`}
                >
                  {a.estado === "ok" ? "✓" : a.estado === "atencion" ? "!" : "✕"}
                </span>
                {a.texto}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {chequeo.refuerzos.length ? (
        <div className="grid gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Qué reforzar</p>
          {chequeo.refuerzos.map((r) => (
            <div key={r.titulo} className="rounded-lg border border-zinc-200 p-3 text-sm">
              <p className="font-semibold text-zinc-900">{r.titulo}</p>
              <p className="text-zinc-600">{r.detalle}</p>
            </div>
          ))}
        </div>
      ) : null}

      {chequeo.documentos.length ? (
        <div className="grid gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Documentos que te faltan</p>
          <ul className="list-disc pl-5 text-sm text-zinc-700">
            {chequeo.documentos.map((doc) => (
              <li key={doc}>{doc}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
