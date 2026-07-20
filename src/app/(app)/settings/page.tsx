import { StageScreen } from "@/components/app/stage-screen";

export default function SettingsPage() {
  return (
    <StageScreen
      title="Organization settings"
      stage="Stage 1+ — expand as features land"
      description="Branding, default pricing books, units, and member roles. Backed by organizations and organization_members in Postgres."
    />
  );
}
