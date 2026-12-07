import { Hammer } from "lucide-react";
import { EmptyState, Panel } from "../ui";

export default function ComingSoon({ title, phase }) {
  return (
    <Panel title={title}>
      <EmptyState icon={Hammer} title="Halaman ini belum dibuat" text={`Dikerjakan pada ${phase}.`} />
    </Panel>
  );
}