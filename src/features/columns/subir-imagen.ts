"use client";

import { upload } from "@vercel/blob/client";

const LADO_MAXIMO = 2000;
const CALIDAD = 0.85;
const LIMITE_MS = 90_000;

/**
 * Achica la foto en el navegador (lado mayor de 2000 px, WebP) y la sube directo a
 * Vercel Blob. Así no pasa por el servidor, que corta los envíos de más de 1 MB.
 * Devuelve la dirección pública de la imagen.
 */
export async function subirImagen(archivo: File, carpeta = "columnas"): Promise<string> {
  if (!archivo.type.startsWith("image/")) {
    throw new Error(`"${archivo.name}" no es una imagen.`);
  }
  const reducida = await reducir(archivo).catch(() => null);
  const final = reducida ?? archivo;
  const extension = final.type === "image/webp" ? "webp" : final.type === "image/png" ? "png" : "jpg";
  const base =
    archivo.name
      .replace(/\.[^.]+$/, "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase()
      .slice(0, 60) || "imagen";

  // Si el almacenamiento rechaza la foto, la librería reintenta en silencio durante
  // varios minutos. Cortamos antes y avisamos.
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), LIMITE_MS);
  try {
    const blob = await upload(`${carpeta}/${base}.${extension}`, final, {
      access: "public",
      handleUploadUrl: "/api/admin/imagenes",
      contentType: final.type,
      abortSignal: corte.signal,
    });
    return blob.url;
  } catch (e) {
    if (corte.signal.aborted) {
      throw new Error(
        `"${archivo.name}" no terminó de subir en ${LIMITE_MS / 1000} segundos. ` +
          "Revisá la conexión y probá de nuevo; si vuelve a pasar, el almacenamiento de imágenes de Vercel está rechazando la subida.",
      );
    }
    const detalle = e instanceof Error ? e.message : String(e);
    if (/No autorizado/i.test(detalle)) throw new Error("La sesión venció: volvé a entrar al panel y probá de nuevo.");
    throw new Error(`No se pudo subir "${archivo.name}". Detalle: ${detalle}`);
  } finally {
    clearTimeout(reloj);
  }
}

async function reducir(archivo: File): Promise<Blob | null> {
  // Los GIF se suben tal cual para no perder la animación
  if (archivo.type === "image/gif") return null;
  const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close();
  const webp = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", CALIDAD));
  if (webp && webp.type === "image/webp") return webp;
  // Safari viejo no genera WebP: JPEG
  return new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", CALIDAD));
}
