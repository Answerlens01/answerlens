import type { ReactNode } from "react";

// Public pages (login, signup, verify email, reset password) share this centered card.
export default function AuthLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-900">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <p className="text-brand mb-6 text-center text-lg font-semibold">AnswerLens</p>
        {children}
      </div>
    </main>
  );
}
