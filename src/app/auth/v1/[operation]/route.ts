import { getSupabasePublicConfig } from "@/lib/supabase";

const noStore = { "Cache-Control": "no-store" };

async function proxyAuth(request: Request, { params }: { params: Promise<{ operation: string }> }) {
  const { operation } = await params;
  const query = new URL(request.url).searchParams;
  const grantType = query.get("grant_type");
  const isTokenRequest = request.method === "POST" && operation === "token"
    && (grantType === "password" || grantType === "refresh_token");
  const isUserRequest = request.method === "GET" && operation === "user";
  const isLogoutRequest = request.method === "POST" && operation === "logout";
  if (!isTokenRequest && !isUserRequest && !isLogoutRequest) {
    return Response.json({ message: "Unsupported authentication request." }, { status: 404, headers: noStore });
  }

  const config = getSupabasePublicConfig();
  if (!config) {
    return Response.json({ message: "Administrator sign-in is temporarily unavailable." }, { status: 503, headers: noStore });
  }

  try {
    const upstreamUrl = new URL(`auth/v1/${operation}`, `${config.url.replace(/\/+$/, "")}/`);
    if (isTokenRequest && grantType) upstreamUrl.searchParams.set("grant_type", grantType);
    const scope = query.get("scope");
    if (isLogoutRequest && scope) upstreamUrl.searchParams.set("scope", scope);

    const headers = new Headers({ apikey: config.key });
    for (const name of ["content-type", "x-supabase-api-version"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (!isTokenRequest) {
      const authorization = request.headers.get("authorization");
      if (authorization) headers.set("authorization", authorization);
    }

    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body: isTokenRequest ? await request.text() : undefined,
      cache: "no-store",
      redirect: "error",
    });

    const responseHeaders = new Headers(noStore);
    for (const name of ["content-type", "x-supabase-api-version", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ message: "Unable to reach the sign-in service. Please try again." }, { status: 502, headers: noStore });
  }
}

export const GET = proxyAuth;
export const POST = proxyAuth;
