import { isLoggedIn } from "@/lib/auth";
import { sql } from "@/lib/db";

/** An expense's invoice photo, for people who are logged in. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isLoggedIn())) return new Response("Log in first", { status: 401 });
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return new Response("Not found", { status: 404 });

  const [photo] = await sql<{ data: string }>`select data from expense_photos where expense_id = ${id}`;
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(photo.data, "base64"), {
    headers: {
      "content-type": "image/jpeg",
      // A photo never changes once saved.
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
