import { HelpCenter } from "@/components/help/HelpCenter";

export const metadata = {
  title: "Help & FAQ | Trial Compass",
};

// Server component so the page keeps its metadata; all interactivity lives in HelpCenter.
export default function HelpPage() {
  return <HelpCenter />;
}
