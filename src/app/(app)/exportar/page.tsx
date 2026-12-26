import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { PdfExportClient } from "@/components/export/pdf-export-client";

export const metadata = {
  title: "Exportar reporte PDF",
};

export default async function ExportPage() {
  await requireAuthenticatedContext();
  return <PdfExportClient />;
}
