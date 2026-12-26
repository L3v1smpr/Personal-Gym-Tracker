import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { DatabaseErrorBanner } from "@/components/layout/database-error-banner";
import { ProfileSettingsForm } from "@/components/profile/profile-settings-form";

export const metadata = {
  title: "Perfil y ajustes",
};

export default async function ProfilePage() {
  const { user, profile, supabase, dbError } = await requireAuthenticatedContext();
  const { data: consentLogs, error } = await supabase
    .from("privacy_consent_logs")
    .select("*")
    .eq("user_id", user.id)
    .order("recorded_at", { ascending: false })
    .limit(10);

  return (
    <div className="space-y-6">
      {dbError ? <DatabaseErrorBanner message={dbError} /> : null}
      <ProfileSettingsForm
        profile={profile}
        email={user.email}
        consentLogs={error ? [] : (consentLogs ?? [])}
      />
    </div>
  );
}
