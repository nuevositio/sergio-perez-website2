/*
 * Contenido de una columna: texto en párrafos (separados por una línea en blanco)
 * e imágenes en su propia línea con la forma ![pie de foto](https://...).
 * Dos o más imágenes seguidas forman una galería. Una línea que empieza con "## " es un intertítulo.
 */

const IMAGEN = /^!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/;

type Bloque =
  | { tipo: "titulo"; texto: string }
  | { tipo: "texto"; lineas: string[] }
  | { tipo: "imagenes"; imagenes: { url: string; pie: string }[] };

export function bloquesDe(contenido: string): Bloque[] {
  const bloques: Bloque[] = [];
  for (const parrafo of contenido.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    let actual: Bloque | null = null;
    for (const cruda of parrafo.split("\n")) {
      const linea = cruda.trim();
      if (!linea) continue;
      if (linea.startsWith("## ")) {
        actual = { tipo: "titulo", texto: linea.slice(3).trim() };
        bloques.push(actual);
        continue;
      }
      const m = IMAGEN.exec(linea);
      if (m) {
        if (actual?.tipo !== "imagenes") {
          actual = { tipo: "imagenes", imagenes: [] };
          bloques.push(actual);
        }
        actual.imagenes.push({ pie: m[1].trim(), url: m[2] });
      } else {
        if (actual?.tipo !== "texto") {
          actual = { tipo: "texto", lineas: [] };
          bloques.push(actual);
        }
        actual.lineas.push(cruda.trimEnd());
      }
    }
  }
  // Imágenes en párrafos consecutivos también se agrupan en una galería
  return bloques.reduce<Bloque[]>((acc, b) => {
    const prev = acc[acc.length - 1];
    if (b.tipo === "imagenes" && prev?.tipo === "imagenes") prev.imagenes.push(...b.imagenes);
    else acc.push(b);
    return acc;
  }, []);
}

/** El texto sin las imágenes, para resúmenes y descripciones. */
export function textoPlano(contenido: string) {
  return contenido
    .split("\n")
    .filter((l) => !IMAGEN.test(l.trim()))
    .map((l) => l.replace(/^\s*## /, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** La primera imagen del contenido, si hay. */
export function primeraImagen(contenido: string) {
  for (const l of contenido.split("\n")) {
    const m = IMAGEN.exec(l.trim());
    if (m) return m[2];
  }
  return null;
}

export function ContenidoColumna({ contenido, titulo }: { contenido: string; titulo: string }) {
  return (
    <div className="prose prose-zinc prose-lg mt-8 max-w-none">
      {bloquesDe(contenido).map((b, i) => {
        if (b.tipo === "titulo") {
          return <h2 key={i}>{b.texto}</h2>;
        }
        if (b.tipo === "texto") {
          return (
            <p key={i}>
              {b.lineas.map((linea, j) => (
                <span key={j}>
                  {linea}
                  {j < b.lineas.length - 1 && <br />}
                </span>
              ))}
            </p>
          );
        }
        if (b.imagenes.length === 1) {
          const [img] = b.imagenes;
          return (
            <figure key={i} className="not-prose my-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.pie || titulo}
                loading="lazy"
                className="mx-auto max-h-[80vh] w-auto max-w-full rounded-xl border border-zinc-200"
              />
              {img.pie ? <figcaption className="mt-3 text-center text-sm text-zinc-500">{img.pie}</figcaption> : null}
            </figure>
          );
        }
        return (
          <div key={i} className="not-prose my-10 grid gap-4 sm:grid-cols-2">
            {b.imagenes.map((img, j) => (
              <figure key={j}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.pie || titulo}
                  loading="lazy"
                  className="aspect-[4/5] w-full rounded-xl border border-zinc-200 object-cover"
                />
                {img.pie ? <figcaption className="mt-2 text-sm text-zinc-500">{img.pie}</figcaption> : null}
              </figure>
            ))}
          </div>
        );
      })}
    </div>
  );
}
