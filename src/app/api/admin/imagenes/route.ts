import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Autoriza la subida directa de imágenes desde el panel a Vercel Blob.
 * El navegador pide un permiso de un solo uso y sube el archivo sin pasar por este servidor.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const sesion = (await cookies()).get("admin_session")?.value;
        const secreto = process.env.ADMIN_SESSION_SECRET;
        if (!sesion || !secreto || sesion !== secreto) throw new Error("No autorizado.");
        if (!/^columnas\/[a-z0-9-]+\.(webp|jpe?g|png|gif|avif)$/.test(pathname)) {
          throw new Error("Nombre de archivo no permitido.");
        }
        return {
          allowedContentTypes: ["image/webp", "image/jpeg", "image/png", "image/gif", "image/avif"],
          maximumSizeInBytes: 15 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : "No se pudo autorizar la subida.";
    return NextResponse.json({ error: mensaje }, { status: mensaje === "No autorizado." ? 401 : 400 });
  }
}
