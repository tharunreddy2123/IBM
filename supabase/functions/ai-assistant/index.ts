import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

interface Config {
  openshiftApiUrl: string;
  openshiftToken: string;
  openaiApiKey: string;
}

let cachedConfig: Config | null = null;
let configFetchedAt = 0;
const CONFIG_TTL = 5 * 60 * 1000;

async function getConfig(): Promise<Config> {
  const now = Date.now();
  if (cachedConfig && now - configFetchedAt < CONFIG_TTL) {
    return cachedConfig;
  }

  const envUrl = (Deno.env.get("OPENSHIFT_API_URL") || "").trim();
  const envToken = (Deno.env.get("OPENSHIFT_TOKEN") || "").trim();
  const envOpenAI = (Deno.env.get("OPENAI_API_KEY") || "").trim();
  const isValidUrl = envUrl.startsWith("https://") || envUrl.startsWith("http://");

  if (isValidUrl && envToken && envOpenAI) {
    cachedConfig = { openshiftApiUrl: envUrl, openshiftToken: envToken, openaiApiKey: envOpenAI };
    configFetchedAt = now;
    return cachedConfig;
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/openshift_config?select=key,value`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
    });
    if (res.ok) {
      const rows = await res.json() as Array<{ key: string; value: string }>;
      const get = (key: string) => rows.find(r => r.key === key)?.value || "";
      const config = {
        openshiftApiUrl: get("OPENSHIFT_API_URL").trim(),
        openshiftToken: get("OPENSHIFT_TOKEN").trim(),
        openaiApiKey: get("OPENAI_API_KEY"),
      };
      if (config.openshiftApiUrl && config.openshiftToken) {
        cachedConfig = config;
        configFetchedAt = now;
        return config;
      }
    }
  } catch { /* continue */ }

  return { openshiftApiUrl: "", openshiftToken: "", openaiApiKey: "" };
}

async function fetchOpenShift(path: string, config: Config): Promise<unknown> {
  if (!config.openshiftApiUrl || !config.openshiftToken) return null;
  const url = `${config.openshiftApiUrl}${path}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${config.openshiftToken}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) return null;
  return await res.json();
}

async function getClusterContext(config: Config): Promise<string> {
  try {
    const projects = await fetchOpenShift("/apis/project.openshift.io/v1/projects", config);
    const ns = (projects as { items?: Array<{ metadata: { name: string }; status: { phase: string } }> })?.items || [];
    const namespaceNames = ns.map(n => n.metadata.name);

    const [podsResults, depResults, evtResults] = await Promise.all([
      Promise.allSettled(namespaceNames.map(name =>
        fetchOpenShift(`/api/v1/namespaces/${name}/pods`, config) as Promise<{ items?: Array<{ metadata: { name: string; namespace: string }; spec: { containers: Array<{ name: string; image: string; resources?: { requests?: { cpu?: string; memory?: string }; limits?: { cpu?: string; memory?: string } } }> }; status: { phase: string; containerStatuses?: Array<{ name: string; restartCount: number; ready: boolean; state: Record<string, unknown> }> } }> }>
      )),
      Promise.allSettled(namespaceNames.map(name =>
        fetchOpenShift(`/apis/apps/v1/namespaces/${name}/deployments`, config) as Promise<{ items?: Array<{ metadata: { name: string; namespace: string }; spec: { replicas: number; template: { spec: { containers: Array<{ image: string }> } } }; status: { replicas: number; updatedReplicas: number; availableReplicas: number; readyReplicas: number; unavailableReplicas: number; conditions?: Array<{ type: string; status: string; reason: string; message: string }> } }> }>
      )),
      Promise.allSettled(namespaceNames.map(name =>
        fetchOpenShift(`/api/v1/namespaces/${name}/events`, config) as Promise<{ items?: Array<{ involvedObject: { name: string; namespace: string; kind: string }; reason: string; message: string; type: string; count: number; lastTimestamp: string; source: { component: string } }> }>
      )),
    ]);

    const podList: Array<{ metadata: { name: string; namespace: string }; spec: { containers: Array<{ name: string; image: string; resources?: { requests?: { cpu?: string; memory?: string }; limits?: { cpu?: string; memory?: string } } }> }; status: { phase: string; containerStatuses?: Array<{ name: string; restartCount: number; ready: boolean; state: Record<string, unknown> }> } }> = [];
    podsResults.forEach(r => { if (r.status === 'fulfilled' && r.value?.items) podList.push(...r.value.items); });

    const depList: Array<{ metadata: { name: string; namespace: string }; spec: { replicas: number; template: { spec: { containers: Array<{ image: string }> } } }; status: { replicas: number; updatedReplicas: number; availableReplicas: number; readyReplicas: number; unavailableReplicas: number; conditions?: Array<{ type: string; status: string; reason: string; message: string }> } }> = [];
    depResults.forEach(r => { if (r.status === 'fulfilled' && r.value?.items) depList.push(...r.value.items); });

    const evtList: Array<{ involvedObject: { name: string; namespace: string; kind: string }; reason: string; message: string; type: string; count: number; lastTimestamp: string; source: { component: string } }> = [];
    evtResults.forEach(r => { if (r.status === 'fulfilled' && r.value?.items) evtList.push(...r.value.items); });

    const runningPods = podList.filter(p => p.status.phase === "Running").length;
    const failedPods = podList.filter(p => p.status.phase === "Failed").length;
    const pendingPods = podList.filter(p => p.status.phase === "Pending").length;
    const warningEvents = evtList.filter(e => e.type === "Warning");

    let context = `## Cluster Status\n\n`;
    context += `**Projects:** ${ns.length}\n`;
    context += `**Pods:** ${podList.length} total (${runningPods} running, ${pendingPods} pending, ${failedPods} failed)\n`;
    context += `**Deployments:** ${depList.length}\n`;
    context += `**Warning Events:** ${warningEvents.length}\n\n`;

    // Project details
    context += `## Projects\n\n`;
    ns.forEach(n => {
      const nsPods = podList.filter(p => p.metadata.namespace === n.metadata.name);
      const nsDeps = depList.filter(d => d.metadata.namespace === n.metadata.name);
      const nsRunning = nsPods.filter(p => p.status.phase === "Running").length;
      context += `- **${n.metadata.name}**: ${nsPods.length} pods (${nsRunning} running), ${nsDeps.length} deployments, phase: ${n.status.phase}\n`;
    });

    // Pod details
    if (podList.length > 0) {
      context += `\n## Pod Details\n\n`;
      podList.slice(0, 30).forEach(p => {
        const restarts = p.status.containerStatuses?.reduce((s, cs) => s + cs.restartCount, 0) || 0;
        const images = p.spec.containers.map(c => c.image).join(", ");
        const crashLoop = p.status.containerStatuses?.some(cs => {
          const w = cs.state as { waiting?: { reason: string } };
          return w?.waiting?.reason === "CrashLoopBackOff" || w?.waiting?.reason === "ImagePullBackOff";
        });
        context += `- **${p.metadata.namespace}/${p.metadata.name}**: ${p.status.phase}${crashLoop ? " (CRASHING)" : ""}, restarts: ${restarts}, images: ${images}\n`;
      });
    }

    // Deployment details
    if (depList.length > 0) {
      context += `\n## Deployment Details\n\n`;
      depList.forEach(d => {
        const image = d.spec.template.spec.containers[0]?.image || "unknown";
        const unhealthy = (d.status.unavailableReplicas || 0) > 0;
        context += `- **${d.metadata.namespace}/${d.metadata.name}**: ${d.status.availableReplicas || 0}/${d.spec.replicas} available${unhealthy ? " (UNHEALTHY)" : ""}, image: ${image}\n`;
        if (d.status.conditions) {
          d.status.conditions.filter(c => c.status === "False" && c.type !== "Progressing").forEach(c => {
            context += `  - ${c.type}: ${c.reason} - ${c.message}\n`;
          });
        }
      });
    }

    // Warning events
    if (warningEvents.length > 0) {
      context += `\n## Warning Events\n\n`;
      warningEvents.slice(0, 15).forEach(e => {
        context += `- **${e.involvedObject.namespace}/${e.involvedObject.name}** (${e.involvedObject.kind}): ${e.reason} - ${e.message.substring(0, 150)}\n`;
      });
    }

    return context;
  } catch (err) {
    return `Error fetching cluster context: ${err.message}`;
  }
}

async function callOpenAI(messages: Array<{ role: string; content: string }>, apiKey: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
      temperature: 0.7,
      max_tokens: 1500,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error: ${res.status} - ${err}`);
  }

  const data = await res.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices?.[0]?.message?.content || "No response generated.";
}

const SYSTEM_PROMPT = `You are an expert OpenShift/Kubernetes operations assistant for the IBM AI - OpenShift Intelligent Operations Dashboard. You help DevOps and SRE teams monitor, troubleshoot, and optimize their OpenShift clusters.

Your capabilities:
- Analyze cluster health, pod status, deployment rollouts, and events
- Diagnose issues like CrashLoopBackOff, OOMKilled, ImagePullBackOff, Failed deployments
- Provide actionable remediation steps with specific oc/kubectl commands
- Explain OpenShift concepts and best practices
- Suggest scaling, resource optimization, and reliability improvements

Guidelines:
- Be concise but thorough. Use bullet points and numbered steps for remediation.
- Always reference specific resources from the cluster context when relevant.
- Provide actual oc commands users can run.
- If you see warning events or unhealthy deployments, proactively highlight them.
- Format responses with markdown for readability.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { question } = await req.json();

    if (!question) {
      return new Response(
        JSON.stringify({ error: "Missing 'question' field" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const config = await getConfig();
    const context = await getClusterContext(config);

    let answer: string;

    if (config.openaiApiKey) {
      const messages = [
        { role: "system", content: `${SYSTEM_PROMPT}\n\n## Current Cluster Context\n\n${context}` },
        { role: "user", content: question },
      ];
      answer = await callOpenAI(messages, config.openaiApiKey);
    } else {
      // Fallback to rule-based responses if no OpenAI key
      answer = generateFallbackResponse(question, context);
    }

    // Save conversation
    const supaRes = await fetch(`${SUPABASE_URL}/rest/v1/ai_conversations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        question,
        answer,
        context: { cluster_summary: context.substring(0, 500) },
      }),
    });

    if (!supaRes.ok) {
      console.error("Failed to save conversation:", await supaRes.text());
    }

    return new Response(
      JSON.stringify({ answer }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function generateFallbackResponse(question: string, context: string): string {
  const q = question.toLowerCase();

  if (q.includes("health") || q.includes("status") || q.includes("overview")) {
    return `Based on the current cluster state:\n\n${context}\n\nThe cluster appears to be operational. I recommend monitoring the warning events and any unhealthy deployments listed above for potential issues.`;
  }

  if (q.includes("pod") && (q.includes("fail") || q.includes("crash") || q.includes("error"))) {
    return `Looking at pod health:\n\n${context}\n\nTo troubleshoot failing pods:\n1. Check pod events: \`oc describe pod <name>\`\n2. Review container logs: \`oc logs <pod-name>\`\n3. Check for CrashLoopBackOff or OOMKilled states\n4. Verify resource limits and requests are appropriate`;
  }

  if (q.includes("deployment") && (q.includes("rollout") || q.includes("replica") || q.includes("scaling"))) {
    return `Deployment status:\n\n${context}\n\nFor rollout issues:\n1. Check deployment status: \`oc rollout status deployment/<name>\`\n2. Review replica availability gaps\n3. Verify image pull secrets and container registry access\n4. Check resource quotas in the namespace`;
  }

  return `Cluster context:\n\n${context}\n\nI can help with:\n- Cluster health and status overview\n- Pod failure troubleshooting\n- Deployment rollout issues\n- Alert and event investigation\n- Project/namespace management\n\nWhat specific area would you like to explore?`;
}
