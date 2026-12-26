import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no está configurado." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  // 1) Intento preferente: RPC SECURITY DEFINER que elimina en cascada desde auth.users
  const { error: rpcErr } = await supabase.rpc("delete_my_account");
  if (!rpcErr) {
    await supabase.auth.signOut().catch(() => undefined);
    return NextResponse.json({ ok: true, deletedAuthUser: true });
  }

  // 2) Respaldo con service role si está configurado en servidor
  const admin = createAdminClient();
  if (admin) {
    const { error: adminErr } = await admin.auth.admin.deleteUser(user.id);
    if (!adminErr) {
      await supabase.auth.signOut().catch(() => undefined);
      return NextResponse.json({ ok: true, deletedAuthUser: true });
    }
  }

  // 3) Último respaldo (si migración 3 aún no se aplica): borrar datos de negocio y anonimizar perfil
  await supabase.from("workout_sessions").delete().eq("user_id", user.id);
  await supabase.from("workout_templates").delete().eq("user_id", user.id);
  await supabase.from("exercises").delete().eq("user_id", user.id);
  await supabase
    .from("profiles")
    .update({
      display_name: "Cuenta eliminada",
      bodyweight_kg: null,
      onboarding_completed: false,
    })
    .eq("id", user.id);

  await supabase.auth.signOut().catch(() => undefined);

  return NextResponse.json({
    ok: true,
    deletedAuthUser: false,
    message:
      "Tus datos de entrenamiento fueron eliminados y tu perfil anonimizado. Para borrar definitivamente el acceso de Auth, ejecuta la migración 20261226000003_ley_21719_privacy.sql en Supabase.",
  });
}
