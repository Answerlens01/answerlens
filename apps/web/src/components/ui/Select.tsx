import { useId, type SelectHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Select({
  label,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }): React.JSX.Element {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        className={cn(
          "border-border bg-background text-foreground focus-visible:outline-brand rounded-md border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
