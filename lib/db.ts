import "server-only";
import { neon } from "@neondatabase/serverless";

type Query = (text: string, params?: unknown[]) => Promise<unknown[]>;

// One statement, so a cold start pays for a single round trip. The lock keeps
// two first-ever requests from creating the tables at the same moment.
const SCHEMA = `
do $$ begin
  perform pg_advisory_xact_lock(3622);
  create table if not exists projects (
    id integer generated always as identity primary key,
    name text not null,
    address text,
    created_at timestamptz not null default now()
  );
  create table if not exists workers (
    id integer generated always as identity primary key,
    project_id integer not null references projects on delete cascade,
    name text not null,
    daily_rate numeric(8, 2)
  );
  create index if not exists workers_project on workers (project_id);
  create table if not exists workdays (
    worker_id integer not null references workers on delete cascade,
    day date not null,
    primary key (worker_id, day)
  );
  -- Added later: a description, and the days a project starts and ends.
  -- Projects made before then start on their first worked day, if earlier.
  if not exists (
    select from information_schema.columns
    where table_schema = current_schema() and table_name = 'projects' and column_name = 'start_date'
  ) then
    alter table projects add column description text, add column start_date date, add column end_date date;
    update projects p set start_date = least(p.created_at::date, (
      select min(d.day) from workdays d join workers w on w.id = d.worker_id where w.project_id = p.id
    ));
    alter table projects alter column start_date set default current_date,
      alter column start_date set not null;
  end if;
  create table if not exists project_days (
    project_id integer not null references projects on delete cascade,
    day date not null,
    note text not null,
    primary key (project_id, day)
  );
  create table if not exists expenses (
    id integer generated always as identity primary key,
    project_id integer not null references projects on delete cascade,
    supplier text not null,
    invoice_number text,
    day date not null,
    amount numeric(10, 2) not null,
    note text,
    created_at timestamptz not null default now()
  );
  create index if not exists expenses_project on expenses (project_id);
  -- Kept apart, so lists of expenses never load the pictures.
  create table if not exists expense_photos (
    expense_id integer primary key references expenses on delete cascade,
    data text not null
  );
  -- Before, after and day photos, and the preview (cover). The small copy is for lists.
  create table if not exists photos (
    id integer generated always as identity primary key,
    project_id integer not null references projects on delete cascade,
    kind text not null check (kind in ('before', 'after', 'day', 'cover')),
    day date not null,
    cover boolean not null default false,
    data bytea not null,
    thumb bytea not null,
    created_at timestamptz not null default now()
  );
  create index if not exists photos_project on photos (project_id);
  create table if not exists login_failures (
    ip text not null,
    at timestamptz not null default now()
  );
end $$`;

async function connect(): Promise<Query> {
  let query: Query;
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = neon(url);
    query = (text, params) => client.query(text, params);
  } else if (process.env.NODE_ENV !== "production") {
    const { mkdirSync } = await import("node:fs");
    const { PGlite } = await import("@electric-sql/pglite");
    mkdirSync(".data", { recursive: true });
    const local = await PGlite.create(".data/db");
    query = async (text, params) => (await local.query(text, params)).rows;
  } else {
    throw new Error("DATABASE_URL is not set. Connect a Postgres database to the project.");
  }
  return query;
}

// Kept on globalThis so hot reloads don't open the local database twice, and
// re-run the schema when an edit changes it.
const store = globalThis as { crewDb?: Promise<Query>; crewReady?: Promise<Query>; crewSchema?: string };

function ready() {
  if (!store.crewReady || store.crewSchema !== SCHEMA) {
    store.crewDb ??= connect().catch((error) => {
      store.crewDb = undefined;
      throw error;
    });
    store.crewSchema = SCHEMA;
    store.crewReady = store.crewDb
      .then(async (query) => {
        await query(SCHEMA);
        return query;
      })
      .catch((error) => {
        store.crewReady = undefined;
        throw error;
      });
  }
  return store.crewReady;
}

/** Runs a query. Interpolated values are sent as parameters, never as SQL. */
export async function sql<Row>(text: TemplateStringsArray, ...values: unknown[]): Promise<Row[]> {
  const query = await ready();
  const statement = text.reduce((all, part, i) => `${all}$${i}${part}`);
  return (await query(statement, values)) as Row[];
}
