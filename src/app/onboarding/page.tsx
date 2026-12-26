import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { DatabaseErrorBanner } from "@/components/layout/database-error-banner";
import { OnboardingForm } from "@/components/profile/onboarding-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Configuración inicial",
};

export default async function OnboardingPage() {
  const { profile, dbError } = await requireAuthenticatedContext();
  return (
    <>
      {dbError ? (
        <div className="mx-auto max-w-lg px-4 pt-6">
          <DatabaseErrorBanner message={dbError} />
        </div>
      ) : null}
      <OnboardingForm profile={profile} />
    </>
  );
}
