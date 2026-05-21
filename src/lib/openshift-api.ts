const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

async function openshiftFetch(path: string): Promise<unknown> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase configuration missing. Please check your environment variables.');
  }

  const url = `${SUPABASE_URL}/functions/v1/openshift-proxy?path=${encodeURIComponent(path)}`;
  
  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!res.ok) {
      const body = await res.text();
      let errorMsg = `OpenShift API error: ${res.status} ${res.statusText}`;
      let errorDetails = null;
      
      try {
        const parsed = JSON.parse(body);
        if (parsed.error) {
          errorMsg = parsed.error;
          errorDetails = parsed.details || parsed.path;
        } else if (parsed.message) {
          errorMsg = parsed.message;
        }
      } catch {
        // If body is not JSON, use it as error message
        if (body && body.length < 200) {
          errorMsg = body;
        }
      }
      
      // Provide helpful error messages based on status code
      if (res.status === 401) {
        errorMsg = 'Authentication failed. Please check your OpenShift token.';
      } else if (res.status === 403) {
        errorMsg = `Access forbidden: ${errorDetails || 'You may not have permission to access this resource'}`;
      } else if (res.status === 404) {
        errorMsg = `Resource not found: ${path}`;
      } else if (res.status === 503) {
        errorMsg = 'OpenShift API credentials not configured. Please set up your connection.';
      }
      
      const error = new Error(errorMsg);
      (error as any).status = res.status;
      (error as any).details = errorDetails;
      throw error;
    }
    
    return res.json();
  } catch (error) {
    // Network errors or other fetch failures
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Network error: Unable to connect to OpenShift proxy. Please check your internet connection.');
    }
    throw error;
  }
}

export interface OCNamespace {
  metadata: { name: string; uid: string; creationTimestamp: string; labels?: Record<string, string> };
  spec: { finalizers: string[] };
  status: { phase: string };
}

export interface OCPodContainer {
  name: string;
  image: string;
  resources?: { requests?: { cpu?: string; memory?: string }; limits?: { cpu?: string; memory?: string } };
}

export interface OCPodContainerStatus {
  name: string;
  restartCount: number;
  state: Record<string, unknown>;
  ready: boolean;
  image: string;
}

export interface OCPod {
  metadata: { name: string; namespace: string; uid: string; creationTimestamp: string };
  spec: { nodeName?: string; containers: OCPodContainer[] };
  status: { phase: string; containerStatuses?: OCPodContainerStatus[] };
}

export interface OCNode {
  metadata: { name: string; uid: string; labels: Record<string, string>; creationTimestamp: string };
  status: { conditions: Array<{ type: string; status: string; reason: string; message: string }>; capacity: { cpu: string; memory: string; pods: string }; allocatable: { cpu: string; memory: string; pods: string } };
}

export interface OCDeployment {
  metadata: { name: string; namespace: string; uid: string; creationTimestamp: string };
  spec: { replicas: number; selector: Record<string, unknown>; template: Record<string, unknown> };
  status: { replicas: number; updatedReplicas: number; availableReplicas: number; readyReplicas: number; unavailableReplicas: number; conditions?: Array<{ type: string; status: string; reason: string; message: string; lastUpdateTime: string }> };
}

export interface OCEvent {
  metadata: { name: string; uid: string; creationTimestamp: string };
  involvedObject: { name: string; namespace: string; kind: string };
  reason: string;
  message: string;
  source: { component: string };
  type: string;
  count: number;
  lastTimestamp: string;
}

// Use OpenShift Projects API (works with sandbox RBAC)
export async function getNamespaces(): Promise<OCNamespace[]> {
  const data = await openshiftFetch('/apis/project.openshift.io/v1/projects') as { items?: OCNamespace[] };
  return data.items || [];
}

// Fetch pods across all accessible namespaces (per-namespace to avoid 403)
export async function getPods(namespace?: string): Promise<OCPod[]> {
  if (namespace) {
    const data = await openshiftFetch(`/api/v1/namespaces/${namespace}/pods`) as { items?: OCPod[] };
    return data.items || [];
  }
  const namespaces = await getNamespaces();
  const results = await Promise.allSettled(
    namespaces.map(ns =>
      openshiftFetch(`/api/v1/namespaces/${ns.metadata.name}/pods`) as Promise<{ items?: OCPod[] }>
    )
  );
  const pods: OCPod[] = [];
  results.forEach(r => {
    if (r.status === 'fulfilled' && r.value?.items) pods.push(...r.value.items);
  });
  return pods;
}

// Fetch nodes (may be restricted in sandbox)
export async function getNodes(): Promise<OCNode[]> {
  try {
    const data = await openshiftFetch('/api/v1/nodes') as { items?: OCNode[] };
    return data.items || [];
  } catch {
    return [];
  }
}

// Fetch deployments across all accessible namespaces
export async function getDeployments(namespace?: string): Promise<OCDeployment[]> {
  if (namespace) {
    const data = await openshiftFetch(`/apis/apps/v1/namespaces/${namespace}/deployments`) as { items?: OCDeployment[] };
    return data.items || [];
  }
  const namespaces = await getNamespaces();
  const results = await Promise.allSettled(
    namespaces.map(ns =>
      openshiftFetch(`/apis/apps/v1/namespaces/${ns.metadata.name}/deployments`) as Promise<{ items?: OCDeployment[] }>
    )
  );
  const deployments: OCDeployment[] = [];
  results.forEach(r => {
    if (r.status === 'fulfilled' && r.value?.items) deployments.push(...r.value.items);
  });
  return deployments;
}

// Fetch events across all accessible namespaces
export async function getEvents(namespace?: string): Promise<OCEvent[]> {
  if (namespace) {
    const data = await openshiftFetch(`/api/v1/namespaces/${namespace}/events`) as { items?: OCEvent[] };
    return data.items || [];
  }
  const namespaces = await getNamespaces();
  const results = await Promise.allSettled(
    namespaces.map(ns =>
      openshiftFetch(`/api/v1/namespaces/${ns.metadata.name}/events`) as Promise<{ items?: OCEvent[] }>
    )
  );
  const events: OCEvent[] = [];
  results.forEach(r => {
    if (r.status === 'fulfilled' && r.value?.items) events.push(...r.value.items);
  });
  return events;
}

export async function getPodLogs(namespace: string, podName: string, container?: string): Promise<string> {
  let path = `/api/v1/namespaces/${namespace}/pods/${podName}/log?tailLines=100`;
  if (container) path += `&container=${container}`;
  const data = await openshiftFetch(path);
  return typeof data === 'string' ? data : JSON.stringify(data);
}

export function getPodAge(creationTimestamp: string): string {
  const created = new Date(creationTimestamp);
  const now = new Date();
  const diffMs = now.getTime() - created.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days > 0) return `${days}d`;
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours > 0) return `${hours}h`;
  const minutes = Math.floor(diffMs / (1000 * 60));
  return `${minutes}m`;
}

export function getPodStatus(pod: OCPod): string {
  const containerStatuses = pod.status.containerStatuses || [];

  if (containerStatuses.some(cs => {
    const waiting = cs.state as { waiting?: { reason?: string } };
    return waiting?.waiting?.reason === 'CrashLoopBackOff';
  })) {
    return 'CrashLoopBackOff';
  }

  if (containerStatuses.some(cs => {
    const terminated = cs.state as { terminated?: { reason?: string } };
    return terminated?.terminated?.reason === 'OOMKilled';
  })) {
    return 'OOMKilled';
  }

  if (containerStatuses.some(cs => {
    const waiting = cs.state as { waiting?: { reason?: string } };
    return waiting?.waiting?.reason === 'ImagePullBackOff';
  })) {
    return 'ImagePullBackOff';
  }

  if (containerStatuses.some(cs => {
    const waiting = cs.state as { waiting?: { reason?: string } };
    return waiting?.waiting?.reason === 'ContainerCreating';
  })) {
    return 'ContainerCreating';
  }

  return pod.status.phase;
}

export function getPodCpuRequestCores(pod: OCPod): number {
  return pod.spec.containers.reduce((sum, container) => {
    const cpuRequest = container.resources?.requests?.cpu;
    if (!cpuRequest) return sum;

    if (cpuRequest.endsWith('m')) {
      const milliCores = Number.parseFloat(cpuRequest.slice(0, -1));
      return sum + (Number.isFinite(milliCores) ? milliCores / 1000 : 0);
    }

    const cores = Number.parseFloat(cpuRequest);
    return sum + (Number.isFinite(cores) ? cores : 0);
  }, 0);
}

export function getPodHealthStatus(pod: OCPod): 'healthy' | 'warning' | 'critical' {
  const containerStatuses = pod.status.containerStatuses || [];
  const status = getPodStatus(pod);
  const highRestarts = containerStatuses.some(cs => cs.restartCount > 5);

  if (status === 'CrashLoopBackOff' || status === 'OOMKilled' || status === 'ImagePullBackOff' || pod.status.phase === 'Failed') return 'critical';
  if (highRestarts || status === 'Pending' || status === 'ContainerCreating') return 'warning';
  return 'healthy';
}

export function getNodeRole(node: OCNode): string {
  const labels = node.metadata.labels || {};
  if (labels['node-role.kubernetes.io/master'] !== undefined || labels['node-role.kubernetes.io/control-plane'] !== undefined) return 'master';
  return 'worker';
}

export function getNodeConditions(node: OCNode): Array<{ type: string; status: string }> {
  return (node.status.conditions || []).map(c => ({ type: c.type, status: c.status }));
}

export function isNodeReady(node: OCNode): boolean {
  return node.status.conditions?.some(c => c.type === 'Ready' && c.status === 'True') || false;
}
