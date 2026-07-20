import { StageScreen } from "@/components/app/stage-screen";

export default function CalibrationIndexPage() {
  return (
    <StageScreen
      title="Calibration"
      stage="Stage 2: calibration modal and audit trail"
      description="OCR scale review, two-point and known-dimension calibration, confidence, and recalibration when rotation or assumptions change. Accessed from each sheet in Stage 2."
    />
  );
}
