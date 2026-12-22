import { redirect } from "next/navigation";

import { DEFAULT_APP_PATH } from "@/lib/auth-cookie";

export default function HomePage(): never {
  redirect(DEFAULT_APP_PATH);
}
