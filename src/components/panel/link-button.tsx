import { IconBrokenChainLink1, IconChainLink1 } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Beside a setting's row: whether it moves with the other sounds. */
export function LinkButton({
  name,
  linked,
  onToggle,
}: {
  /** The setting's, as it's read out. */
  name: string;
  linked: boolean;
  onToggle: () => void;
}) {
  const Icon = linked ? IconChainLink1 : IconBrokenChainLink1;
  return (
    <button
      type="button"
      aria-label={`${linked ? "Detach" : "Link"} ${name.toLowerCase()}`}
      title={
        linked ? "Detach from the other sounds" : "Link to the other sounds"
      }
      onClick={onToggle}
      className={cn(
        "relative mr-0.5 flex size-7 shrink-0 items-center justify-center rounded-full transition-[color,background-color,scale,opacity] duration-150 ease-out before:absolute before:-inset-y-1 before:-right-2 before:left-0 hover:bg-control-hover hover:text-foreground active:scale-90 pointer-coarse:mr-1 pointer-coarse:size-8 pointer-coarse:before:-inset-y-1.5",
        linked
          ? "text-label group-hover/setting:text-muted-foreground"
          : "text-foreground",
      )}
    >
      <Icon size={16} />
    </button>
  );
}
