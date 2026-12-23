import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export const SignUpFlow = () => {
  return (
    <HonestPreviewPage
      feature="Signup bonuses"
      title="Signup bonuses are disabled"
      description="This flow does not invent remaining spots, online user counts, reviews, earnings, or welcome credits."
      details="Account creation uses the configured sign-in service. No signup bonus, premium unlock, or scarcity claim is offered."
      primaryHref="/signup"
      primaryLabel="Open signup"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
};

export default SignUpFlow;
