"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { buildSlug } from "@/lib/slug";
import { postFormSchema } from "@/features/columns/schemas";

async function getDefaultAuthorId(): Promise<string> {
  const author = await prisma.user.findFirst({ select: { id: true } });
  if (!author) {
    throw new Error(
      "No hay ningún usuario en la base de datos. " +
        "Crea al menos un usuario antes de publicar columnas."
    );
  }
  return author.id;
}

async function requireAdminSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("admin_session");
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!session?.value || !secret || session.value !== secret) {
    redirect("/admin/login");
  }
}

/**
 * La imagen destacada llega como dirección: el navegador ya la subió a Vercel Blob.
 * Solo se aceptan direcciones del almacenamiento de Blob.
 */
function featuredImageDe(formData: FormData): string | null {
  const url = String(formData.get("featuredImage") || "").trim();
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com")) return url;
  } catch {
    /* dirección inválida */
  }
  throw new Error("La imagen destacada no es válida. Volvé a subirla.");
}

function normalizePostData(formData: FormData) {
  const title = String(formData.get("title") || "").trim();
  const slugInput = String(formData.get("slug") || "").trim();

  const parsed = postFormSchema.safeParse({
    title,
    subtitle: String(formData.get("subtitle") || "").trim() || undefined,
    slug: buildSlug(slugInput || title),
    excerpt: String(formData.get("excerpt") || "").trim(),
    content: String(formData.get("content") || "").trim(),
    status: String(formData.get("status") || "draft"),
    seoTitle: String(formData.get("seoTitle") || "").trim() || undefined,
    seoDescription: String(formData.get("seoDescription") || "").trim() || undefined,
    categoryId: String(formData.get("categoryId") || "").trim(),
  });

  if (!parsed.success) {
    throw new Error("Formulario invalido. Revisa los campos obligatorios.");
  }

  return parsed.data;
}

export async function createPostAction(formData: FormData) {
  await requireAdminSession();
  const data = normalizePostData(formData);

  const slugExists = await prisma.post.findUnique({ where: { slug: data.slug } });
  if (slugExists) {
    throw new Error("Ya existe una columna con ese slug.");
  }

  const featuredImage = featuredImageDe(formData);

  const authorId = await getDefaultAuthorId();

  try {
    await prisma.post.create({
      data: {
        ...data,
        featuredImage,
        authorId,
        publishedAt: data.status === "published" ? new Date() : null,
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[createPost] Error Prisma:", detail);
    throw new Error(`No se pudo guardar la columna. Detalle técnico: ${detail}`);
  }

  revalidatePath("/");
  revalidatePath("/admin/columnas");
  revalidatePath("/columnas");
  redirect("/admin/columnas?success=created");
}

export async function updatePostAction(postId: string, formData: FormData) {
  await requireAdminSession();
  const data = normalizePostData(formData);

  const current = await prisma.post.findUnique({ where: { id: postId } });
  if (!current) {
    throw new Error("No se encontro la columna.");
  }

  const slugExists = await prisma.post.findUnique({ where: { slug: data.slug } });
  if (slugExists && slugExists.id !== postId) {
    throw new Error("Ya existe otra columna con ese slug.");
  }

  const featuredImage = featuredImageDe(formData);

  try {
    await prisma.post.update({
      where: { id: postId },
      data: {
        ...data,
        featuredImage,
        publishedAt:
          data.status === "published"
            ? current.publishedAt ?? new Date()
            : null,
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[updatePost] Error Prisma:", detail);
    throw new Error(`No se pudo actualizar la columna. Detalle técnico: ${detail}`);
  }

  revalidatePath("/");
  revalidatePath("/admin/columnas");
  revalidatePath("/columnas");
  revalidatePath(`/columnas/${current.slug}`);
  redirect("/admin/columnas?success=updated");
}

export async function deletePostAction(formData: FormData) {
  await requireAdminSession();
  const postId = String(formData.get("postId") || "").trim();

  if (!postId) {
    throw new Error("ID de columna invalido.");
  }

  const current = await prisma.post.findUnique({ where: { id: postId } });

  await prisma.post.delete({ where: { id: postId } });

  revalidatePath("/admin/columnas");
  revalidatePath("/columnas");

  if (current?.slug) {
    revalidatePath(`/columnas/${current.slug}`);
  }
}
