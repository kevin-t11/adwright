import Image from "next/image";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <Image
        src="/logo.png"
        alt=""
        width={24}
        height={24}
        priority
        className="size-6 rounded-[6px] shadow-raised"
      />
      <span className="font-heading text-[15px] font-bold tracking-[-0.3px] text-foreground">
        Adwright
      </span>
    </span>
  );
}
