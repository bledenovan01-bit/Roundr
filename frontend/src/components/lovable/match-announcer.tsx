import { useStore } from "@/src/store/session-store";
import { LiveNoticeBanner } from "../live-notice-banner";

// Presentation only: the store owns the message and its corresponding audio.
export function MatchAnnouncer() {
  const notice = useStore(s => s.notice);
  return <LiveNoticeBanner notice={notice} variant="lovable" />;
}
