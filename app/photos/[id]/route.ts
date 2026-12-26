import { isLoggedIn } from "@/lib/auth";
import { sql } from "@/lib/db";

/** A project photo, for people who are logged in. `?small` gives the copy made for lists. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isLoggedIn())) return new Response("Log in first", { status: 401 });
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return new Response("Not found", { status: 404 });

  const small = new URL(request.url).searchParams.has("small");
  const [photo] = await sql<{ data: string }>`
    select encode(case when ${small}::boolean then thumb else data end, 'base64') as data
    from photos where id = ${id}`;
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(photo.data, "base64"), {
    headers: {
      "content-type": "image/jpeg",
      // A photo never changes once saved.
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
