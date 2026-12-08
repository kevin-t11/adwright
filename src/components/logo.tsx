import Image from "next/image";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <Image src="/logo.svg" alt="" width={20} height={20} priority className="size-5" />
      <span className="font-heading text-[15px] font-bold tracking-[-0.3px] text-foreground">
        Adwright
      </span>
    </span>
  );
}
