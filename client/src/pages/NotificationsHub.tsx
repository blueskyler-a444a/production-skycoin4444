import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function NotificationsHub() {
  return (
    <HonestPreviewPage
      feature="Notifications hub"
      title="Notification hub alerts are unpublished"
      description="This unused hub does not invent trading signals, marketplace alerts, or social activity."
      details="Public notifications stay on the stored notifications page. Trading and marketplace alerts remain empty while financial features are disabled."
      primaryHref="/notifications"
      primaryLabel="Notifications"
    />
  );
}
