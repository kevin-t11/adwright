import type { ComponentType, ReactNode, SVGProps } from "react";

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}
export type IconComponent = ComponentType<IconProps>;

function createIcon(displayName: string, shapes: ReactNode): IconComponent {
  function Icon({ size = 24, children, ...props }: IconProps) {
    const labelled = Boolean(props["aria-label"] || props["aria-labelledby"]);
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden={labelled ? undefined : true}
        role={labelled ? "img" : undefined}
        {...props}
      >
        {shapes}
        {children}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

export function createIcons<T extends Record<string, ReactNode>>(definitions: T) {
  return Object.fromEntries(
    Object.entries(definitions).map(([name, shapes]) => [name, createIcon(name, shapes)]),
  ) as Record<keyof T, IconComponent>;
}
