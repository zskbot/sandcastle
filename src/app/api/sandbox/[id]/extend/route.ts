import { NextResponse } from "next/server";
import { getAuthedWorkspace } from "@/lib/api/get-authed-workspace";
import { sandboxDisabledResponse } from "@/lib/sandbox/disabled-response";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const result = await getAuthedWorkspace(params);
  if (result instanceof NextResponse) return result;
  return sandboxDisabledResponse();
}
