import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { OnboardingForm } from "@/components/profile/onboarding-form";

export const metadata = {
  title: "Configuración inicial",
};

export default async function OnboardingPage() {
  const { profile } = await requireAuthenticatedContext();
  return <OnboardingForm profile={profile} />;
}
