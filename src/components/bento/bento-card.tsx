"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const CardActiveContext = createContext(false);

export function useCardActive() {
  return useContext(CardActiveContext);
}

type BentoCardProps = {
  title: string;
  description: string;
  textPosition?: "top" | "bottom";
  className?: string;
  children: ReactNode;
};

export function BentoCard({
  title,
  description,
  textPosition = "bottom",
  className,
  children,
}: BentoCardProps) {
  const ref = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [canHover, setCanHover] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Touch devices have no hover, so cards animate while they are mostly on screen.
  useEffect(() => {
    if (canHover || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.6,
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [canHover]);

  const active = canHover ? hovered : inView;

  const text = (
    <div className={cn("relative z-10 p-6", textPosition === "bottom" && "mt-auto")}>
      <h3 className="font-heading text-[15px] leading-5 font-bold text-foreground">{title}</h3>
      <p className="mt-2 max-w-[22.5rem] text-[13.5px] leading-5 tracking-[-0.005em] text-pretty text-muted-foreground">
        {description}
      </p>
    </div>
  );

  return (
    <CardActiveContext.Provider value={active}>
      <article
        ref={ref}
        data-active={active}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "group/card relative isolate flex min-h-[260px] flex-col overflow-hidden rounded-2xl bg-card shadow-card",
          className,
        )}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none">
          {children}
        </div>
        {text}
      </article>
    </CardActiveContext.Provider>
  );
}
