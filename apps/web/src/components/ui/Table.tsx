import type { TableHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Table({
  className,
  ...props
}: TableHTMLAttributes<HTMLTableElement>): React.JSX.Element {
  return (
    <div className="border-border overflow-x-auto rounded-lg border">
      <table className={cn("w-full text-left text-sm", className)} {...props} />
    </div>
  );
}

export function Th({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <th scope="col" className="border-border bg-surface border-b px-3 py-2 font-medium">
      {children}
    </th>
  );
}

export function Td({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <td className="border-border border-b px-3 py-2">{children}</td>;
}
