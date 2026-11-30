import { CircleDot, Droplet, FlaskConical, Milk, Pipette, SprayCan, type LucideProps } from "lucide-react";
import type { CategoryId } from "./data";

/** Pote de crema con tapa, dibujado con el mismo estilo de línea que los íconos de lucide. */
function CreamJar({ size = 24, strokeWidth = 2, className, ...props }: LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="4" y="5" width="16" height="4" rx="1.5" />
      <path d="M5 9v8.5A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5V9" />
      <path d="M9 13.5h6" />
    </svg>
  );
}

const icons: Record<CategoryId, React.ComponentType<LucideProps>> = {
  perfumeria: SprayCan,
  cosmeticos: CreamJar,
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
