"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, passwordMatches, requireLogin, startSession } from "@/lib/auth";
import { addDays, isDay, today } from "@/lib/day";
import { sql } from "@/lib/db";
import { isLocale, LOCALE_COOKIE, type Problem } from "@/lib/i18n";

// Actions return the problem to show, or null when all went well.
type Result = Promise<Problem | null>;

function text(form: FormData, field: string, max: number) {
  return String(form.get(field) ?? "").trim().slice(0, max);
}

function id(value: unknown) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) throw new Error("Bad id");
  return number;
}

export async function logIn(_: Problem | null, form: FormData): Result {
  if (!process.env.APP_PASSWORD) return "notConfigured";

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const [{ failures }] = await sql<{ failures: number }>`
    select count(*)::int as failures from login_failures
    where ip = ${ip} and at > now() - interval '15 minutes'`;
  if (failures >= 10) return "tooManyTries";

  if (!passwordMatches(String(form.get("password") ?? ""))) {
    await sql`delete from login_failures where at < now() - interval '1 day'`;
    await sql`insert into login_failures (ip) values (${ip})`;
    return "wrongPassword";
  }
  await startSession();
  redirect("/");
}

/** Open to everyone: the login page has the language picker too. */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    path: "/",
  });
  revalidatePath("/", "layout");
}

export async function logOut() {
  await endSession();
  redirect("/login");
}

/** Adds a project, or updates it when the form carries an id. */
export async function saveProject(form: FormData): Result {
  await requireLogin();
  const name = text(form, "name", 80);
  const address = text(form, "address", 160) || null;
  if (!name) return "projectName";

  if (form.get("id")) {
    await sql`update projects set name = ${name}, address = ${address}
      where id = ${id(form.get("id"))}`;
  } else {
    await sql`insert into projects (name, address) values (${name}, ${address})`;
  }
  revalidatePath("/", "layout");
  return null;
}

export async function deleteProject(projectId: number): Result {
  await requireLogin();
  await sql`delete from projects where id = ${id(projectId)}`;
  revalidatePath("/", "layout");
  redirect("/");
}

/** Adds a worker to a project, or updates one when the form carries an id. */
export async function saveWorker(form: FormData): Result {
  await requireLogin();
  const name = text(form, "name", 80);
  const typedRate = text(form, "rate", 12).replace(",", ".");
  if (!name) return "workerName";
  if (typedRate && !/^\d{1,5}(\.\d{1,2})?$/.test(typedRate)) return "rate";
  const rate = typedRate || null;

  if (form.get("id")) {
    await sql`update workers set name = ${name}, daily_rate = ${rate}
      where id = ${id(form.get("id"))}`;
  } else {
    await sql`insert into workers (project_id, name, daily_rate)
      values (${id(form.get("projectId"))}, ${name}, ${rate})`;
  }
  revalidatePath("/", "layout");
  return null;
}

export async function deleteWorker(workerId: number): Result {
  await requireLogin();
  await sql`delete from workers where id = ${id(workerId)}`;
  revalidatePath("/", "layout");
  return null;
}

export async function setWorked(workerId: number, day: string, worked: boolean): Result {
  await requireLogin();
  // A phone can be a day ahead of the server's clock, never more.
  if (!isDay(day) || day > addDays(today("UTC"), 1)) throw new Error("Bad day");

  if (worked) {
    await sql`insert into workdays (worker_id, day) values (${id(workerId)}, ${day})
      on conflict do nothing`;
  } else {
    await sql`delete from workdays where worker_id = ${id(workerId)} and day = ${day}`;
  }
  revalidatePath("/", "layout");
  return null;
}
