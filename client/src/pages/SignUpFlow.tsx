import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export const SignUpFlow = () => {
  return (
    <HonestPreviewPage
      feature="Signup bonuses"
      title="Signup bonuses are disabled"
      description="This flow does not invent remaining spots, online user counts, reviews, earnings, or welcome credits."
      details="Account access uses PGP signed-challenge authentication. Public registration stays disabled. No signup bonus, premium unlock, or scarcity claim is offered."
      primaryHref="/signup"
      primaryLabel="Open signup"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
};

export default SignUpFlow;
