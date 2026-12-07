"use client";

import { useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { Category, Post } from "@prisma/client";
import { buildSlug } from "@/lib/slug";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ContenidoColumna, textoPlano } from "@/features/columns/contenido";
import { subirImagen } from "@/features/columns/subir-imagen";

type PostFormProps = {
  categories: Category[];
  submitLabel: string;
  action: (formData: FormData) => Promise<void>;
  post?: Pick<
    Post,
    | "title"
    | "subtitle"
    | "slug"
    | "excerpt"
    | "content"
    | "status"
    | "seoTitle"
    | "seoDescription"
    | "categoryId"
    | "featuredImage"
  >;
};

export function PostForm({ categories, submitLabel, action, post }: PostFormProps) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(post?.slug));
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? "");
  const [seoTitleEdited, setSeoTitleEdited] = useState(Boolean(post?.seoTitle));
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription ?? "");
  const [seoDescriptionEdited, setSeoDescriptionEdited] = useState(Boolean(post?.seoDescription));

  const [featuredImage, setFeaturedImage] = useState(post?.featuredImage ?? "");
  const [subiendo, setSubiendo] = useState<"" | "destacada" | "contenido">("");
  const [errorImagen, setErrorImagen] = useState("");
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const contenidoRef = useRef<HTMLTextAreaElement>(null);

  function cambiarContenido(valor: string) {
    setContent(valor);
    if (!seoDescriptionEdited) {
      const plain = textoPlano(valor);
      setSeoDescription(plain.slice(0, 155) + (plain.length > 155 ? "…" : ""));
    }
  }

  async function subirDestacada(archivo: File | undefined) {
    if (!archivo) return;
    setErrorImagen("");
    setSubiendo("destacada");
    try {
      setFeaturedImage(await subirImagen(archivo));
    } catch (e) {
      setErrorImagen(e instanceof Error ? e.message : "No se pudo subir la imagen.");
    } finally {
      setSubiendo("");
    }
  }

  async function insertarImagenes(archivos: FileList | null) {
    if (!archivos?.length) return;
    setErrorImagen("");
    setSubiendo("contenido");
    // Se guarda la posición del cursor antes de subir
    const area = contenidoRef.current;
    const inicio = area?.selectionStart ?? content.length;
    const fin = area?.selectionEnd ?? content.length;
    try {
      const urls: string[] = [];
      for (const archivo of Array.from(archivos)) urls.push(await subirImagen(archivo));
      const bloque = urls.map((u) => `![](${u})`).join("\n");
      const antes = content.slice(0, inicio).replace(/\s+$/, "");
      const despues = content.slice(fin).replace(/^\s+/, "");
      const nuevo = `${antes}${antes ? "\n\n" : ""}${bloque}${despues ? "\n\n" : ""}${despues}`;
      cambiarContenido(nuevo);
      setVistaPrevia(false);
      requestAnimationFrame(() => {
        const pos = (antes ? antes.length + 2 : 0) + 2; // dentro de los corchetes del primer pie de foto
        contenidoRef.current?.focus();
        contenidoRef.current?.setSelectionRange(pos, pos);
      });
    } catch (e) {
      setErrorImagen(e instanceof Error ? e.message : "No se pudo subir la imagen.");
    } finally {
      setSubiendo("");
    }
  }

  const suggestedSlug = useMemo(() => buildSlug(title), [title]);
  const suggestedSeoTitle = useMemo(() => title.trim().slice(0, 60), [title]);
  const suggestedSeoDescription = useMemo(() => {
    const plain = textoPlano(content);
    return plain.slice(0, 155) + (plain.length > 155 ? "…" : "");
  }, [content]);

  return (
    <form action={action} className="space-y-5 rounded-xl border border-zinc-200 bg-white p-6">
      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">Titulo</label>
        <Input
          name="title"
          value={title}
          onChange={(event) => {
            const nextTitle = event.target.value;
            setTitle(nextTitle);
            if (!slugEdited) setSlug(buildSlug(nextTitle));
            if (!seoTitleEdited) setSeoTitle(nextTitle.trim().slice(0, 60));
          }}
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">Subtitulo</label>
        <Input name="subtitle" defaultValue={post?.subtitle ?? ""} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">Slug</label>
        <Input
          name="slug"
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(buildSlug(event.target.value));
          }}
          required
        />
        {!slugEdited && suggestedSlug ? (
          <p className="mt-1 text-xs text-zinc-500">Sugerido: {suggestedSlug}</p>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">Categoria</label>
        <Select name="categoryId" defaultValue={post?.categoryId ?? ""} required>
          <option value="" disabled>
            Selecciona una categoria
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">Extracto</label>
        <Textarea name="excerpt" defaultValue={post?.excerpt ?? ""} rows={3} required />
      </div>

      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="contenido" className="block text-sm font-medium text-zinc-700">Contenido</label>
          <div className="flex gap-2">
            <label
              className={`cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-900 ${subiendo ? "pointer-events-none opacity-50" : ""}`}
            >
              {subiendo === "contenido" ? "Subiendo…" : "Insertar imagen"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  void insertarImagenes(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => setVistaPrevia((v) => !v)}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-900"
            >
              {vistaPrevia ? "Volver a editar" : "Vista previa"}
            </button>
          </div>
        </div>
        <textarea
          id="contenido"
          ref={contenidoRef}
          name="content"
          value={content}
          onChange={(e) => cambiarContenido(e.target.value)}
          rows={16}
          required={!vistaPrevia}
          hidden={vistaPrevia}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
        />
        {vistaPrevia ? (
          <div className="rounded-lg border border-zinc-200 bg-[#f8f7f4] px-5 py-2">
            <ContenidoColumna contenido={content} titulo={title} />
          </div>
        ) : (
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Separá los párrafos con una línea en blanco. Cada imagen queda en su línea como{" "}
            <code className="rounded bg-zinc-100 px-1">![pie de foto](dirección)</code>: lo que escribas entre los
            corchetes aparece debajo de la foto. Dos o más imágenes seguidas forman una galería. Para un intertítulo,
            empezá la línea con <code className="rounded bg-zinc-100 px-1">## </code>.
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">Imagen destacada</label>
        <input type="hidden" name="featuredImage" value={featuredImage} />
        {featuredImage ? (
          <div className="flex flex-wrap items-end gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featuredImage} alt="" className="h-40 w-auto max-w-full rounded-lg border border-zinc-200 object-cover" />
            <div className="flex gap-2">
              <label
                className={`cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-900 ${subiendo ? "pointer-events-none opacity-50" : ""}`}
              >
                {subiendo === "destacada" ? "Subiendo…" : "Cambiar"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void subirDestacada(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <button
                type="button"
                onClick={() => setFeaturedImage("")}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-red-600 hover:text-red-700"
              >
                Quitar
              </button>
            </div>
          </div>
        ) : (
          <label
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 hover:border-zinc-900 hover:text-zinc-800 ${subiendo ? "pointer-events-none opacity-50" : ""}`}
          >
            <span className="font-semibold">{subiendo === "destacada" ? "Subiendo…" : "Elegir imagen destacada"}</span>
            <span className="text-xs">JPG, PNG o WebP. Se achica sola antes de subir.</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void subirDestacada(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        )}
        {errorImagen ? <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{errorImagen}</p> : null}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">SEO title</label>
        <Input
          name="seoTitle"
          value={seoTitle}
          onChange={(e) => { setSeoTitleEdited(true); setSeoTitle(e.target.value); }}
          maxLength={60}
        />
        <p className="mt-1 text-xs text-zinc-400">
          {seoTitle.length}/60 car.
          {!seoTitleEdited && suggestedSeoTitle && (
            <> · <button type="button" className="underline" onClick={() => setSeoTitle(suggestedSeoTitle)}>Usar título</button></>
          )}
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">SEO description</label>
        <Textarea
          name="seoDescription"
          value={seoDescription}
          onChange={(e) => { setSeoDescriptionEdited(true); setSeoDescription(e.target.value); }}
          rows={3}
          maxLength={155}
        />
        <p className="mt-1 text-xs text-zinc-400">
          {seoDescription.length}/155 car.
          {!seoDescriptionEdited && suggestedSeoDescription && (
            <> · <button type="button" className="underline" onClick={() => setSeoDescription(suggestedSeoDescription)}>Usar contenido</button></>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-5">
        <BotonGuardar valor="published" principal>
          Publicar
        </BotonGuardar>
        <BotonGuardar valor="draft">Guardar borrador</BotonGuardar>
        {subiendo ? (
          <span className="text-xs text-amber-700">
            Hay una imagen subiendo: si guardás ahora, la columna se guarda sin esa imagen.
          </span>
        ) : null}
        {post?.status && (
          <span className="ml-auto text-xs text-zinc-400">
            Estado actual: <span className="font-medium">{post.status === "published" ? "Publicado" : "Borrador"}</span>
          </span>
        )}
      </div>
    </form>
  );
}

function BotonGuardar({ valor, principal, children }: { valor: "published" | "draft"; principal?: boolean; children: React.ReactNode }) {
  const { pending, data } = useFormStatus();
  const esEste = pending && data?.get("status") === valor;
  return (
    <button
      type="submit"
      name="status"
      value={valor}
      disabled={pending}
      className={
        principal
          ? "rounded-lg bg-zinc-900 px-5 py-2 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-60"
          : "rounded-lg border border-zinc-300 px-5 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
      }
    >
      {esEste ? "Guardando…" : children}
    </button>
  );
}
