import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sandboxDisabledResponse } from "@/lib/sandbox/disabled-response";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Vercel Sandbox lifecycle operations cannot run in a Cloudflare Worker.
  return sandboxDisabledResponse();
}
