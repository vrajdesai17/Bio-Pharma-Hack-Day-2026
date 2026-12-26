import Link from "next/link";
import { FAQ_ENTRIES, type FaqEntryKey } from "@/lib/faq";

export function HelpLink({ entry }: { entry: FaqEntryKey }) {
  const { id, question } = FAQ_ENTRIES[entry];
  return (
    <Link
      href={`/help#${id}`}
      title={question}
      className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-teal-300 bg-teal-50 text-[10px] leading-none text-teal-700 hover:border-teal-400 hover:bg-teal-100 hover:text-teal-900 dark:border-teal-700/60 dark:bg-teal-900/30 dark:text-teal-300 dark:hover:border-teal-500 dark:hover:bg-teal-900/60 dark:hover:text-teal-100"
    >
      ?
    </Link>
  );
}
