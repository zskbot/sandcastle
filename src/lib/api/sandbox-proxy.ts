import { NextResponse } from "next/server";
import { getAuthedSandbox } from "./get-authed-sandbox";

type Handler = (req: Request) => Promise<NextResponse>;

interface ProxyGetOptions {
  params?: (url: URL) => Record<string, string>;
}

interface ProxyPostOptions {
  required?: string[];
}

export function proxyGet({ params }: ProxyGetOptions = {}): Handler {
  return async (req) => {
    const url = new URL(req.url);
    const result = await getAuthedSandbox(url.searchParams.get("workspaceId"));
    if (result instanceof NextResponse) return result;
    return NextResponse.json(
      { error: "Sandbox runtime unavailable", code: "SANDBOX_DISABLED" },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "3600" } },
    );
  };
}

export function proxyPost({ required = [] }: ProxyPostOptions = {}): Handler {
  return async (req) => {
    const json = (await req.json()) as Record<string, unknown>;

    for (const field of required) {
      if (!json[field]) {
        return NextResponse.json({ error: `${field} required` }, { status: 400 });
      }
    }

    const result = await getAuthedSandbox(json.workspaceId as string | null);
    if (result instanceof NextResponse) return result;
    return NextResponse.json(
      { error: "Sandbox runtime unavailable", code: "SANDBOX_DISABLED" },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "3600" } },
    );
  };
}
