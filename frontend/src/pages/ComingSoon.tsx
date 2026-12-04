import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/ui/empty-state";

/** Placeholder for pages built in later phases (F3-F5). */
export default function ComingSoon({ title, phase, icon }: { title: string; phase: string; icon: LucideIcon }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState icon={icon} title="Coming in the next phase" description={`This page is built in ${phase}.`} />
    </>
  );
}
