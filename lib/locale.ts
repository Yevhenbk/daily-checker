import "server-only";
import { cookies, headers } from "next/headers";
import { isLocale, LOCALE_COOKIE, texts, type Locale } from "./i18n";

/** The language picked in the app, else the phone's, else Spanish. */
export async function getLocale(): Promise<Locale> {
  const picked = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(picked)) return picked;
  // Browsers list the languages they prefer in order.
  const preferred = ((await headers()).get("accept-language") ?? "")
    .split(",")
    .map((part) => part.trim().slice(0, 2).toLowerCase());
  return preferred.find(isLocale) ?? "es";
}

export async function getText() {
  return texts[await getLocale()];
}
