import { cn } from "@/lib/utils";

const BASE =
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] whitespace-nowrap transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] pointer-coarse:h-10";

const VARIANTS = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  quiet: "bg-control text-foreground inner-ring hover:bg-control-hover",
  // Only its icon, until you point at it.
  icon: "w-8 px-0 text-muted-foreground hover:bg-control hover:text-foreground pointer-coarse:w-10",
};

export function buttonClass(
  variant: keyof typeof VARIANTS,
  className?: string,
) {
  return cn(BASE, VARIANTS[variant], className);
}
