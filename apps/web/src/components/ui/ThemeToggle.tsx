"use client";

import { Button } from "./Button";

export const THEME_STORAGE_KEY = "al-theme";

export function ThemeToggle(): React.JSX.Element {
  const toggle = (): void => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  };
  return (
    <Button variant="secondary" onClick={toggle}>
      Toggle theme
    </Button>
  );
}
