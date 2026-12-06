import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { sandboxDisabledResponse } from "@/lib/sandbox/disabled-response";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Do not create workspace rows or report a successful VM allocation.
  return sandboxDisabledResponse();
}
