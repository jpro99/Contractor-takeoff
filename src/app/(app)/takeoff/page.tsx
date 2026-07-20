import { StageScreen } from "@/components/app/stage-screen";

export default function TakeoffIndexPage() {
  return (
    <StageScreen
      title="Takeoff workspace (index)"
      stage="Stage 2: manual tools, snapping, layers, undo/redo"
      description="Open a project, pick a plan set, and select a sheet. The full takeoff surface lives on each sheet — tools, layers, and properties (Stage 2)."
    />
  );
}
