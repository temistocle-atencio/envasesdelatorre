import { CircleDot, Droplet, FlaskConical, Milk, Pipette, Sparkles, SprayCan, type LucideProps } from "lucide-react";
import type { CategoryId } from "./data";

const icons: Record<CategoryId, React.ComponentType<LucideProps>> = {
  perfumeria: SprayCan,
  cosmeticos: Sparkles,
  goteros: Pipette,
  "roll-on": Droplet,
  vidrio: FlaskConical,
  plasticos: Milk,
  tapas: CircleDot,
};

export function CategoryIcon({ id, ...props }: { id: CategoryId } & LucideProps) {
  const Icon = icons[id];
  return <Icon aria-hidden="true" {...props} />;
}
