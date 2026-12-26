"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, passwordMatches, requireLogin, startSession } from "@/lib/auth";
import { addDays, isDay, today } from "@/lib/day";
import { sql } from "@/lib/db";
import { isLocale, LOCALE_COOKIE, type Problem } from "@/lib/i18n";
import { canReadInvoices, readInvoice } from "@/lib/invoice-reader";
import type { InvoiceReading } from "@/lib/invoice-text";
import { getLocale } from "@/lib/locale";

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

/** The latest day anyone can mean: a phone can be a day ahead of the server's clock. */
function latestDay() {
  return addDays(today("UTC"), 1);
}

/** The first and last day anyone worked on a project. */
async function workedRange(projectId: number) {
  const [range] = await sql<{ first: string | null; last: string | null }>`
    select min(d.day)::text as first, max(d.day)::text as last
    from workdays d join workers w on w.id = d.worker_id
    where w.project_id = ${projectId}`;
  return range;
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

/**
 * Adds a project, or updates it when the form carries an id. A finished
 * project's form also carries its last day, which can be changed too.
 */
export async function saveProject(form: FormData): Result {
  await requireLogin();
  const name = text(form, "name", 80);
  const address = text(form, "address", 160) || null;
  const description = text(form, "description", 1000) || null;
  const start = text(form, "start", 10);
  const end = form.has("end") ? text(form, "end", 10) : null;
  if (!name) return "projectName";
  if (!isDay(start)) return "startDate";
  if (start > latestDay()) return "startFuture";
  if (end !== null) {
    if (!isDay(end)) return "lastDayDate";
    if (end < start) return "endBeforeStart";
    if (end > latestDay()) return "endFuture";
  }

  const cover = form.has("cover") ? pictures(form, "cover", "coverThumb") : null;
  if (form.has("cover") && !cover) return "badPhoto";

  let projectId: number;
  if (form.get("id")) {
    projectId = id(form.get("id"));
    // Every worked day has to stay inside the project's dates.
    const worked = await workedRange(projectId);
    if (worked.first && worked.first < start) return "startAfterWork";
    if (end && worked.last && worked.last > end) return "endBeforeWork";
    await sql`update projects set name = ${name}, address = ${address},
        description = ${description}, start_date = ${start},
        end_date = coalesce(${end}::date, end_date)
      where id = ${projectId}`;
  } else {
    const [project] = await sql<{ id: number }>`
      insert into projects (name, address, description, start_date)
      values (${name}, ${address}, ${description}, ${start})
      returning id`;
    projectId = project.id;
  }
  if (cover || form.has("removeCover")) await clearCover(projectId);
  if (cover) {
    await sql`insert into photos (project_id, kind, day, cover, data, thumb)
      values (${projectId}, 'cover', current_date, true,
        decode(${cover.data}, 'base64'), decode(${cover.thumb}, 'base64'))`;
  }
  revalidatePath("/", "layout");
  return null;
}

/** Ends a project on its last day. Its days are locked until it is reopened. */
export async function finishProject(form: FormData): Result {
  await requireLogin();
  const projectId = id(form.get("id"));
  const end = text(form, "end", 10);
  if (!isDay(end)) return "lastDayDate";
  if (end > latestDay()) return "endFuture";

  const [project] = await sql<{ start: string }>`
    select start_date::text as start from projects where id = ${projectId}`;
  if (!project) throw new Error("No such project");
  if (end < project.start) return "endBeforeStart";
  const worked = await workedRange(projectId);
  if (worked.last && worked.last > end) return "endBeforeWork";

  await sql`update projects set end_date = ${end} where id = ${projectId}`;
  revalidatePath("/", "layout");
  return null;
}

export async function reopenProject(projectId: number): Result {
  await requireLogin();
  await sql`update projects set end_date = null where id = ${id(projectId)}`;
  revalidatePath("/", "layout");
  return null;
}

export async function deleteProject(projectId: number): Result {
  await requireLogin();
  await sql`delete from projects where id = ${id(projectId)}`;
  revalidatePath("/", "layout");
  redirect("/");
}

/** Saves the note for one day of a project. An empty note deletes it. */
export async function saveDayNote(form: FormData): Result {
  await requireLogin();
  const projectId = id(form.get("projectId"));
  const day = text(form, "day", 10);
  const note = text(form, "note", 1000);
  if (!isDay(day)) throw new Error("Bad day");

  if (note) {
    await sql`insert into project_days (project_id, day, note) values (${projectId}, ${day}, ${note})
      on conflict (project_id, day) do update set note = excluded.note`;
  } else {
    await sql`delete from project_days where project_id = ${projectId} and day = ${day}`;
  }
  revalidatePath("/", "layout");
  return null;
}

export async function deleteDayNote(projectId: number, day: string): Result {
  await requireLogin();
  if (!isDay(day)) throw new Error("Bad day");
  await sql`delete from project_days where project_id = ${id(projectId)} and day = ${day}`;
  revalidatePath("/", "layout");
  return null;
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
  if (!isDay(day) || day > latestDay()) throw new Error("Bad day");

  const [project] = await sql<{ start: string; end: string | null }>`
    select p.start_date::text as start, p.end_date::text as "end"
    from workers w join projects p on p.id = w.project_id
    where w.id = ${id(workerId)}`;
  if (!project) throw new Error("No such worker");
  if (project.end) return "finished";
  if (day < project.start) return "beforeStart";

  if (worked) {
    await sql`insert into workdays (worker_id, day) values (${id(workerId)}, ${day})
      on conflict do nothing`;
  } else {
    await sql`delete from workdays where worker_id = ${id(workerId)} and day = ${day}`;
  }
  revalidatePath("/", "layout");
  return null;
}

const PHOTO = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;
const MAX_PHOTO = 3_000_000; // characters of base64, about 2.2 MB

/** The JPEG in a photo's data URL, or null when it isn't one we take. */
function photoData(value: unknown) {
  const match = typeof value === "string" && value.length <= MAX_PHOTO ? PHOTO.exec(value) : null;
  return match ? match[1] : null;
}

/** A form's photo and its small copy, or null when either isn't one we take. */
function pictures(form: FormData, photo: string, small: string) {
  const data = photoData(form.get(photo));
  const thumb = photoData(form.get(small));
  return data && thumb ? { data, thumb } : null;
}

/** Leaves a project without a preview. One uploaded only for that goes away. */
async function clearCover(projectId: number) {
  await sql`delete from photos where project_id = ${projectId} and kind = 'cover'`;
  await sql`update photos set cover = false where project_id = ${projectId} and cover`;
}

/** Adds a before, after or day photo. A finished project takes them too, like notes. */
export async function addPhoto(form: FormData): Result {
  await requireLogin();
  const projectId = id(form.get("projectId"));
  const kind = text(form, "kind", 10);
  const day = text(form, "day", 10);
  if (!["before", "after", "day"].includes(kind)) throw new Error("Bad kind");
  if (!isDay(day) || day > latestDay()) throw new Error("Bad day");
  const picture = pictures(form, "photo", "thumb");
  if (!picture) return "badPhoto";

  const [project] = await sql<{ start: string }>`
    select start_date::text as start from projects where id = ${projectId}`;
  if (!project) throw new Error("No such project");
  if (kind === "day" && day < project.start) return "beforeStart";

  await sql`insert into photos (project_id, kind, day, data, thumb)
    values (${projectId}, ${kind}, ${day}, decode(${picture.data}, 'base64'), decode(${picture.thumb}, 'base64'))`;
  revalidatePath("/", "layout");
  return null;
}

export async function deletePhoto(photoId: number): Result {
  await requireLogin();
  await sql`delete from photos where id = ${id(photoId)}`;
  revalidatePath("/", "layout");
  return null;
}

/** Makes a photo its project's preview, or stops it being so. */
export async function setCover(photoId: number, cover: boolean): Result {
  await requireLogin();
  const [photo] = await sql<{ project: number }>`
    select project_id as project from photos where id = ${id(photoId)}`;
  if (!photo) throw new Error("No such photo");
  await clearCover(photo.project);
  if (cover) await sql`update photos set cover = true where id = ${id(photoId)}`;
  revalidatePath("/", "layout");
  return null;
}

type Scan = { problem?: Problem; found?: InvoiceReading };

/** Reads an invoice photo. Nothing is saved until the expense form is. */
export async function scanInvoice(photo: string): Promise<Scan> {
  await requireLogin();
  const data = photoData(photo);
  if (!data) return { problem: "badPhoto" };
  if (!canReadInvoices()) return { problem: "noReader" };
  try {
    const found = await readInvoice(data, await getLocale());
    return found ? { found } : { problem: "unreadable" };
  } catch (error) {
    console.error("Reading an invoice failed", error);
    return { problem: "unreadable" };
  }
}

/** Adds an expense, with its photo if there is one, or updates it when the form carries an id. */
export async function saveExpense(form: FormData): Result {
  await requireLogin();
  const supplier = text(form, "supplier", 80);
  const number = text(form, "number", 60) || null;
  const day = text(form, "day", 10);
  const typedAmount = text(form, "amount", 14).replace(/\s|€/g, "").replace(",", ".");
  const note = text(form, "note", 1000) || null;
  if (!supplier) return "supplier";
  if (!isDay(day)) return "expenseDate";
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(typedAmount)) return "amount";

  if (form.get("id")) {
    await sql`update expenses set supplier = ${supplier}, invoice_number = ${number}, day = ${day},
        amount = ${typedAmount}, note = ${note}
      where id = ${id(form.get("id"))}`;
  } else {
    const photo = form.get("photo") ? photoData(form.get("photo")) : null;
    if (form.get("photo") && !photo) return "badPhoto";
    const [expense] = await sql<{ id: number }>`
      insert into expenses (project_id, supplier, invoice_number, day, amount, note)
      values (${id(form.get("projectId"))}, ${supplier}, ${number}, ${day}, ${typedAmount}, ${note})
      returning id`;
    if (photo) await sql`insert into expense_photos (expense_id, data) values (${expense.id}, ${photo})`;
  }
  revalidatePath("/", "layout");
  return null;
}

export async function deleteExpense(expenseId: number): Result {
  await requireLogin();
  await sql`delete from expenses where id = ${id(expenseId)}`;
  revalidatePath("/", "layout");
  return null;
}
