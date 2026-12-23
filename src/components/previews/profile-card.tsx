import Image from "next/image";
import { IconX } from "@/components/icons";
import type { Person } from "./index";

/** Someone's profile on X, as small as X shows it when you point at a name. */
export function ProfileCard({ name, handle, role, work, photo }: Person) {
  return (
    <div className="flex size-full flex-col justify-between p-3.5 text-[13px]/[19px] text-muted-foreground">
      <div className="flex items-center gap-2.5">
        <Image
          src={photo}
          alt=""
          unoptimized
          loading="eager"
          className="size-10 rounded-full"
        />
        <div className="flex-1">
          <p className="text-sm/[20px] font-[525] text-foreground">{name}</p>
          <p>@{handle}</p>
        </div>
        <IconX size={18} />
      </div>
      <div>
        <p className="text-heading">{role}</p>
        <p>{work}</p>
      </div>
    </div>
  );
}
