import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { ProfileSettingsForm } from "@/components/profile/profile-settings-form";

export const metadata = {
  title: "Perfil y ajustes",
};

export default async function ProfilePage() {
  const { user, profile } = await requireAuthenticatedContext();
  return <ProfileSettingsForm profile={profile} email={user.email} />;
}
