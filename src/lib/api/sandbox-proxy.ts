import { NextResponse } from "next/server";
import { getAuthedSandbox } from "./get-authed-sandbox";

type Handler = (req: Request) => Promise<NextResponse>;

interface ProxyPostOptions {
  required?: string[];
}

export function proxyGet(): Handler {
  return async (req) => {
    const url = new URL(req.url);
    return getAuthedSandbox(url.searchParams.get("workspaceId"));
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

    return getAuthedSandbox(json.workspaceId as string | null);
  };
}
