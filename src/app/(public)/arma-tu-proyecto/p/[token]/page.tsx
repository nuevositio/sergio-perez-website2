import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getConvocatoria } from "@/features/fondo-listo/convocatorias";
import { ProyectoView } from "@/features/fondo-listo/proyecto-view";
import { ESTADOS_PAGOS, LINKS_PAGO, PLANES, formatoPesos, vistaPrevia, type Chequeo } from "@/features/fondo-listo/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tu proyecto · Fondo Listo",
  robots: { index: false, follow: false },
};

export default async function ProyectoPage(props: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await props.params;
  const sp = await props.searchParams;
  const paymentId = typeof sp.payment_id === "string" ? sp.payment_id : null;

  const s = await prisma.fondoListoSolicitud.findUnique({ where: { token } });
  if (!s) notFound();
  const conv = getConvocatoria(s.convocatoria);
  const ch = s.chequeo as Chequeo | null;
  // Antes del pago solo viaja la vista previa; el chequeo entero, cuando ya pagó
  const pago = ESTADOS_PAGOS.includes(s.estado);
  const vista = ch && !pago ? vistaPrevia(ch) : null;

  return (
    <ProyectoView
      token={s.token}
      code={s.code}
      titulo={s.titulo}
      convocatoria={conv?.nombre ?? s.convocatoria}
      estado={s.estado}
      plan={s.plan}
      proyecto={s.estado === "generado" ? s.proyecto : null}
      paymentId={paymentId}
      linkPago={s.estado === "pago_pendiente" && s.plan && s.plan in LINKS_PAGO ? LINKS_PAGO[s.plan as keyof typeof LINKS_PAGO] : null}
      minimo={conv?.minimo ?? null}
      vista={s.estado === "chequeo" ? vista : null}
      chequeoCompleto={pago ? ch : null}
      monto={s.plan && s.plan in PLANES ? formatoPesos(PLANES[s.plan as keyof typeof PLANES].precio) : null}
    />
  );
}
