import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listUserTemplates } from "@/services/workouts/templates";
import { RoutineList } from "@/components/routines/routine-list";

export const metadata = {
  title: "Rutinas",
};

export default async function RoutinesPage() {
  const { user, profile, supabase } = await requireAuthenticatedContext();
  const templates = await listUserTemplates(supabase, user.id);

  return (
    <RoutineList
      initialTemplates={templates}
      userId={user.id}
      bodyweightKg={profile.bodyweight_kg}
    />
  );
}
