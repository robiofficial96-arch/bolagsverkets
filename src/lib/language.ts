import { cookies } from "next/headers";
import type { Language } from "@/types/registry";

export async function getRequestLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  const raw = cookieStore.get("lang")?.value;
  return raw === "sv" ? "sv" : "en";
}
