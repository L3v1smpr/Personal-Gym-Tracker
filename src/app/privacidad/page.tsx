import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  PRIVACY_LAW_REFERENCE,
  PRIVACY_POLICY_VERSION,
} from "@/lib/privacy/constants";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Política de Privacidad y Protección de Datos",
  description:
    "Información transparente sobre el tratamiento de datos personales y derechos ARCOP conforme a la Ley N° 21.719 de Chile.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-bg text-text-primary">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Volver al inicio">
          <BrandLogo />
        </Link>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/registro">
            <ArrowLeft className="h-4 w-4" />
            Volver a registro
          </Link>
        </Button>
      </header>

      <main className="mx-auto max-w-4xl px-5 pb-20 pt-4 sm:px-8">
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 space-y-8">
          <div className="space-y-3 border-b border-border pb-6">
            <div className="inline-flex items-center gap-2 rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
              <ShieldCheck className="h-4 w-4" />
              {PRIVACY_LAW_REFERENCE}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Política de Privacidad y Protección de Datos Personales
            </h1>
            <p className="text-sm text-text-secondary">
              Versión vigente: <strong className="text-text-primary">{PRIVACY_POLICY_VERSION}</strong>{" "}
              · Acceso libre, claro y gratuito (Art. 14 ter).
            </p>
          </div>

          <section className="space-y-2.5 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              1. Marco legal y principios rectores
            </h2>
            <p>
              FuerzaLog trata tus datos personales conforme al artículo 19 N° 4 de la
              Constitución Política de la República de Chile y la{" "}
              <strong className="text-text-primary">
                Ley N° 19.628, modificada por la Ley N° 21.719
              </strong>
              , bajo los principios de licitud, finalidad, proporcionalidad/minimización,
              calidad, responsabilidad, seguridad, transparencia y confidencialidad.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              2. Datos tratados y minimización
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-text-primary">Datos de cuenta (necesarios):</strong>{" "}
                correo electrónico (para autenticación y recuperación), nombre visible o{" "}
                <em>alias/seudónimo</em> (no exigimos tu nombre legal completo) y
                preferencias de uso (unidad kg/lb, descanso y tema).
              </li>
              <li>
                <strong className="text-text-primary">Registros deportivos:</strong>{" "}
                rutinas, ejercicios, series, cargas, repeticiones, tiempos, RIR/RPE y
                notas libres de entrenamiento.
              </li>
              <li>
                <strong className="text-text-primary">
                  Métricas físicas y de bienestar (opcionales — consentimiento separado,
                  Arts. 12 y 16):
                </strong>{" "}
                peso corporal, energía previa, fatiga percibida, agujetas y calidad del
                sueño. Por resguardo reforzado, su registro y análisis requieren tu
                consentimiento expreso y separado, revocable en cualquier momento desde{" "}
                <strong className="text-text-primary">Perfil</strong>.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              3. Finalidad y prohibición de venta o publicidad
            </h2>
            <p>
              Tus datos se utilizan <strong className="text-text-primary">exclusivamente</strong>{" "}
              para autenticarte, registrar tus entrenamientos, calcular métricas de
              sobrecarga progresiva y generar los reportes PDF o exportaciones JSON que
              tú solicites. No vendemos, arrendamos ni cedemos tus datos personales a
              terceros, ni realizamos perfilamiento publicitario.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              4. Encargados tecnológicos y transferencias internacionales (Arts. 15 bis, 27 y 28)
            </h2>
            <p>
              Para operar el servicio en la nube utilizamos los siguientes encargados de
              tratamiento, que pueden alojar infraestructura fuera de Chile bajo
              estándares de seguridad y garantías contractuales equivalentes:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-text-primary">Supabase:</strong> autenticación y
                base de datos PostgreSQL con aislamiento estricto por usuario mediante{" "}
                <em>Row Level Security (RLS)</em>.
              </li>
              <li>
                <strong className="text-text-primary">Vercel:</strong> hospedaje de la
                aplicación web y ejecución de rutas del servidor mediante cifrado TLS.
              </li>
              <li>
                <strong className="text-text-primary">MoveKit 3D:</strong> los clips y
                pósters de ejercicios se sirven de forma local/estática desde la propia
                aplicación. FuerzaLog <strong className="text-text-primary">no envía</strong>{" "}
                tus datos personales ni tu historial de entrenamiento a MoveKit.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              5. Seguridad, almacenamiento local y conservación
            </h2>
            <p>
              Los datos en tránsito se protegen con HTTPS/TLS y el acceso a tu base de
              datos se restringe a tu sesión autenticada (
              <code className="rounded bg-surface-elevated px-1 py-0.5 text-xs text-text-primary">
                auth.uid() = user_id
              </code>
              ). Para evitar pérdidas si baja la señal en el gimnasio, la app guarda
              borradores temporales de tu sesión activa únicamente en tu dispositivo (
              <code className="rounded bg-surface-elevated px-1 py-0.5 text-xs text-text-primary">
                IndexedDB
              </code>{" "}
              /{" "}
              <code className="rounded bg-surface-elevated px-1 py-0.5 text-xs text-text-primary">
                localStorage
              </code>
              ), los cuales puedes limpiar desde Perfil o al eliminar tu cuenta.
              Conservamos tus datos únicamente mientras mantengas activa tu cuenta.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              6. Tus derechos ARCOP + Bloqueo
            </h2>
            <p>
              Como titular de datos personales puedes ejercer de forma gratuita, directa e
              inmediata los siguientes derechos desde tu sección{" "}
              <Link href="/perfil" className="font-semibold text-accent hover:underline">
                Perfil → Privacidad y derechos sobre tus datos
              </Link>
              :
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-text-primary">Acceso y Portabilidad:</strong>{" "}
                descarga una copia completa de tus datos en formato estructurado JSON
                legible por máquina.
              </li>
              <li>
                <strong className="text-text-primary">Rectificación:</strong> modifica tu
                alias, peso corporal y preferencias en cualquier momento.
              </li>
              <li>
                <strong className="text-text-primary">
                  Oposición, Bloqueo y Revocación:
                </strong>{" "}
                revoca tu consentimiento de métricas físicas/bienestar (con opción de
                borrar los valores previos) o activa el bloqueo temporal del tratamiento.
              </li>
              <li>
                <strong className="text-text-primary">Cancelación / Supresión:</strong>{" "}
                elimina definitivamente tu cuenta y todos los registros asociados en
                cascada desde la aplicación.
              </li>
            </ul>
            <p>
              Cualquier solicitud adicional de ejercicio de derechos será atendida en un
              plazo máximo de 30 días corridos. Además, conservas el derecho de reclamar
              ante la <strong className="text-text-primary">Agencia de Protección de Datos Personales (APDP)</strong>{" "}
              conforme a la legislación vigente.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary">
              7. Gestión de incidentes y actualizaciones
            </h2>
            <p>
              En caso de detectarse una vulneración de seguridad que implique riesgo para
              tus datos, se aplicarán medidas de contención y las notificaciones
              correspondientes conforme a la Ley N° 21.719 (incluyendo el aviso a la
              autoridad competente dentro de 72 horas y a los titulares afectados sin
              dilación). Si esta política se actualiza en aspectos sustanciales,
              incrementaremos su versión y solicitaremos nueva aceptación cuando
              corresponda.
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            <Button asChild>
              <Link href="/registro">Ir a crear cuenta</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/perfil">Gestionar mis datos en Perfil</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
