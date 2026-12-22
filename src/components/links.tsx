import { links } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Where else to find this, and who made it. */
export function Links({ className }: { className?: string }) {
  return (
    <ul className={cn("flex", className)}>
      {links.map(({ label, href }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="flex h-6.5 items-center rounded-full text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground pointer-coarse:h-10"
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
