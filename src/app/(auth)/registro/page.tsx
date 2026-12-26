import { isSupabaseConfigured } from "@/lib/env";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = {
  title: "Crear cuenta",
};

export default function RegisterPage() {
  return <RegisterForm supabaseReady={isSupabaseConfigured()} />;
}
