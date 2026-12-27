import { notFound } from "next/navigation";
import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { getTemplateById } from "@/services/workouts/templates";
import { listUserPrograms } from "@/services/workouts/programs";
import { RoutineEditor } from "@/components/routines/routine-editor";

export const metadata = {
  title: "Editar rutina",
};

export default async function EditRoutinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile, supabase } = await requireAuthenticatedContext();
  const [template, exercises, programsRes] = await Promise.all([
    getTemplateById(supabase, id),
    listVisibleExercises(supabase),
    listUserPrograms(supabase, user.id),
  ]);

  if (!template || template.user_id !== user.id) {
    notFound();
  }

  return (
    <RoutineEditor
      userId={user.id}
      allExercises={exercises}
      programs={programsRes.programs}
      defaultRestSeconds={profile.default_rest_seconds}
      initial={template}
    />
  );
}
