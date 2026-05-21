import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

let cachedApiUrl = "";
let cachedToken = "";
let configFetchedAt = 0;
const CONFIG_TTL = 5 * 60 * 1000;

async function getOpenShiftConfig(): Promise<{ apiUrl: string; token: string }> {
  const now = Date.now();
  if (cachedApiUrl && cachedToken && now - configFetchedAt < CONFIG_TTL) {
    return { apiUrl: cachedApiUrl, token: cachedToken };
  }

  // Try environment variables first
  const envUrl = (Deno.env.get("OPENSHIFT_API_URL") || "").trim();
  const envToken = (Deno.env.get("OPENSHIFT_TOKEN") || "").trim();

  // Validate env URL is actually a URL, not an oc login command
  const isValidUrl = envUrl.startsWith("https://") || envUrl.startsWith("http://");

  if (isValidUrl && envToken) {
    cachedApiUrl = envUrl;
    cachedToken = envToken;
    configFetchedAt = now;
    return { apiUrl: cachedApiUrl, token: cachedToken };
  }

  // Fall back to database config
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/openshift_config?select=key,value`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
    });
    if (res.ok) {
      const rows = await res.json() as Array<{ key: string; value: string }>;
      const urlRow = rows.find(r => r.key === "OPENSHIFT_API_URL");
      const tokenRow = rows.find(r => r.key === "OPENSHIFT_TOKEN");
      const apiUrl = (urlRow?.value || "").trim();
      const token = (tokenRow?.value || "").trim();
      if (apiUrl.startsWith("https://") && token) {
        cachedApiUrl = apiUrl;
        cachedToken = token;
        configFetchedAt = now;
        return { apiUrl: cachedApiUrl, token: cachedToken };
      }
    }
  } catch {
    // DB fetch failed
  }

  return { apiUrl: "", token: "" };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.searchParams.get("path") || "";

    if (!path) {
      console.error("Missing path parameter");
      return new Response(
        JSON.stringify({ error: "Missing 'path' query parameter" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { apiUrl, token } = await getOpenShiftConfig();

    if (!apiUrl || !token) {
      console.error("OpenShift credentials not configured", {
        hasApiUrl: !!apiUrl,
        hasToken: !!token,
        envUrl: !!Deno.env.get("OPENSHIFT_API_URL"),
        envToken: !!Deno.env.get("OPENSHIFT_TOKEN")
      });
      return new Response(
        JSON.stringify({
          error: "OpenShift API credentials not configured. Please check environment variables or database configuration.",
          details: {
            apiUrlConfigured: !!apiUrl,
            tokenConfigured: !!token
          }
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Ensure apiUrl doesn't have trailing slash and path starts with /
    const baseUrl = apiUrl.replace(/\/+$/, "");
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const fullUrl = `${baseUrl}${normalizedPath}`;

    console.log("Fetching OpenShift API:", { path: normalizedPath, url: baseUrl });

    const response = await fetch(fullUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    console.log("OpenShift API response:", {
      status: response.status,
      statusText: response.statusText,
      path: normalizedPath
    });

    const contentType = response.headers.get("content-type") || "";
    let data: unknown;

    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text };
      }
    }

    // If OpenShift returned an error, include more context
    if (!response.ok) {
      console.error("OpenShift API error:", {
        status: response.status,
        data,
        path: normalizedPath
      });
      
      return new Response(JSON.stringify({
        error: `OpenShift API error: ${response.status} ${response.statusText}`,
        details: data,
        path: normalizedPath
      }), {
        status: response.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Proxy error:", error);
    return new Response(
      JSON.stringify({
        error: error.message,
        type: error.name,
        stack: error.stack
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
