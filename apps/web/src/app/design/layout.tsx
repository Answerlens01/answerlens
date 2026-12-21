import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// Component gallery for design review. Not served in production.
export default function DesignLayout({ children }: { children: ReactNode }): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();
  return <>{children}</>;
}
