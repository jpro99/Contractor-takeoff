import { StageScreen } from "@/components/app/stage-screen";

export default function WorkOrdersPage() {
  return (
    <StageScreen
      title="Work orders"
      stage="Stage 3: work order + export queue"
      description="Internal work orders and tasking derived from the same quantities as the bid — not a separate spreadsheet."
    />
  );
}
