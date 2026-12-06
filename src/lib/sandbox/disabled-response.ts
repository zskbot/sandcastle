import { NextResponse } from "next/server";

/**
 * Cloudflare Workers does not provide the Linux VM/PTY runtime used by Sandcastle.
 * Keep the API contract explicit until a separately provisioned runtime exists.
 */
export function sandboxDisabledResponse() {
  return NextResponse.json(
    {
      error: "Linux sandbox runtime is not available on this deployment.",
      code: "SANDBOX_DISABLED",
    },
    {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": "3600",
      },
    },
  );
}
