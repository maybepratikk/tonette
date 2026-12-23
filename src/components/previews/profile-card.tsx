import Image from "next/image";
import { IconX } from "@/components/icons";
import type { Person } from "./index";

/** Someone's profile on X, as small as X shows it when you point at a name. */
export function ProfileCard({ name, handle, bio, photo }: Person) {
  return (
    <div className="flex size-full flex-col justify-between bg-panel p-4 text-[13px]/[1.45] text-muted-foreground">
      <div className="flex items-center gap-3">
        <Image
          src={photo}
          alt=""
          unoptimized
          loading="eager"
          className="size-11 rounded-full"
        />
        <div className="flex-1">
          <p className="text-sm/[1.45] font-[525] text-foreground">{name}</p>
          <p>@{handle}</p>
        </div>
        <IconX size={18} className="self-start" />
      </div>
      <p>
        {bio.split(/(@\w+)/).map((words, i) =>
          i % 2 ? (
            <span key={i} className="text-foreground">
              {words}
            </span>
          ) : (
            words
          ),
        )}
      </p>
    </div>
  );
}
