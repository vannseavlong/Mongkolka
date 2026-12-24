import { NumberedSteps } from "./numbered-steps";
import { STEPS } from "./content";

export function HowItWorks() {
  return (
    <NumberedSteps
      eyebrow="How it works"
      title="From “we're engaged” to “see you there”"
      description="Three simple steps. No spreadsheets, no group-chat chaos."
      steps={STEPS}
      className="md:grid-cols-3 md:gap-8"
    />
  );
}
