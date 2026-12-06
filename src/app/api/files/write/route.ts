import { proxyPost } from "@/lib/api/sandbox-proxy";

export const POST = proxyPost({ required: ["path"] });
