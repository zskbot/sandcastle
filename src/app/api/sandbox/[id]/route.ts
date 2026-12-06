import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { workspaces } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getAuthedWorkspace } from "@/lib/api/get-authed-workspace";
import { sandboxDisabledResponse } from "@/lib/sandbox/disabled-response";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const result = await getAuthedWorkspace(params);
  if (result instanceof NextResponse) return result;
  return sandboxDisabledResponse();
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const result = await getAuthedWorkspace(params);
  if (result instanceof NextResponse) return result;
  const { session, workspace } = result;
  const body = await req.json();

  if (body.name) {
    const existing = await db
      .select({ id: workspaces.id, name: workspaces.name })
      .from(workspaces)
      .where(eq(workspaces.userId, session.id));
    const conflict = existing.find(
      (w) => w.id !== workspace.id && w.name.toLowerCase() === body.name.toLowerCase(),
    );
    if (conflict) {
      return NextResponse.json(
        { error: "A workspace with that name already exists" },
        { status: 409 },
      );
    }
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (body.icon !== undefined) updates.icon = body.icon;
  if (body.name !== undefined) updates.name = body.name;
  if (body.background !== undefined) updates.background = body.background;

  const [updated] = await db
    .update(workspaces)
    .set(updates)
    .where(and(eq(workspaces.id, workspace.id), eq(workspaces.userId, session.id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ workspace: updated });
}
