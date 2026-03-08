import { getConfig } from "./config";

const NOTION_VERSION = "2022-06-28";
const NOTION_BASE = "https://api.notion.com/v1";
const MAX_RETRIES = 3;
const RATE_LIMIT_INTERVAL_MS = 340; // ~3 requests/second

let lastRequestTime = 0;

async function rateLimitedFetch(url: string, options: RequestInit): Promise<Response> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < RATE_LIMIT_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, RATE_LIMIT_INTERVAL_MS - elapsed));
  }
  lastRequestTime = Date.now();
  return fetch(url, options);
}

async function notionRequest(
  method: string,
  path: string,
  body?: unknown
): Promise<any> {
  const config = getConfig();
  const url = `${NOTION_BASE}${path}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.notionApiKey}`,
    "Notion-Version": NOTION_VERSION,
    "Content-Type": "application/json",
  };

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await rateLimitedFetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (res.ok) return res.json();

    if ((res.status === 429 || res.status === 502 || res.status === 503) && attempt < MAX_RETRIES) {
      const backoff = Math.pow(2, attempt) * 1000;
      await new Promise((r) => setTimeout(r, backoff));
      continue;
    }

    const errorBody = await res.text().catch(() => "");
    if (res.status === 401) {
      throw new NotionError("AUTH_FAILED", "Notion connection lost. Check the API key.");
    }
    throw new NotionError(
      "NOTION_UNREACHABLE",
      `Notion API error ${res.status}: ${errorBody.slice(0, 200)}`
    );
  }

  throw new NotionError("NOTION_UNREACHABLE", "Notion unreachable after retries.");
}

export class NotionError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

// ============================================================
// Empire Status
// ============================================================

export interface NotionEmpireLayer {
  layer: string;
  status: string;
  blockers: string[];
  nextAction: string;
  lastUpdated: string;
  owner: string;
}

export async function queryEmpireStatus(): Promise<NotionEmpireLayer[]> {
  const config = getConfig();
  const data = await notionRequest("POST", `/databases/${config.notionDbEmpireStatus}/query`, {
    page_size: 10,
  });

  return (data.results || []).map((page: any) => {
    const props = page.properties;
    return {
      layer: extractTitle(props.Layer),
      status: extractSelect(props.Status),
      blockers: extractRichText(props.Blockers).split(",").map((s: string) => s.trim()).filter(Boolean),
      nextAction: extractRichText(props["Next Action"]),
      lastUpdated: page.last_edited_time || "",
      owner: extractRichText(props.Owner),
    };
  });
}

// ============================================================
// Tasks
// ============================================================

export interface NotionTask {
  notionPageId: string;
  title: string;
  status: string;
  priority: string;
  layer: string;
  dueDate: string;
  notes: string;
}

export async function queryTasks(layerFilter?: string, statusFilter?: string): Promise<NotionTask[]> {
  const config = getConfig();
  const filters: any[] = [];
  if (layerFilter) {
    filters.push({ property: "Layer", select: { equals: layerFilter } });
  }
  if (statusFilter) {
    filters.push({ property: "Status", select: { equals: statusFilter } });
  }

  const body: any = {
    page_size: 100,
    sorts: [{ property: "Priority", direction: "ascending" }],
  };
  if (filters.length === 1) {
    body.filter = filters[0];
  } else if (filters.length > 1) {
    body.filter = { and: filters };
  }

  const data = await notionRequest("POST", `/databases/${config.notionDbTasks}/query`, body);

  return (data.results || []).map((page: any) => {
    const props = page.properties;
    return {
      notionPageId: page.id,
      title: extractTitle(props.Title),
      status: extractSelect(props.Status),
      priority: extractSelect(props.Priority),
      layer: extractSelect(props.Layer),
      dueDate: extractDate(props["Due Date"]),
      notes: extractRichText(props.Notes),
    };
  });
}

export async function patchTaskComplete(notionPageId: string): Promise<NotionTask> {
  const data = await notionRequest("PATCH", `/pages/${notionPageId}`, {
    properties: { Status: { select: { name: "Done" } } },
  });
  const props = data.properties;
  return {
    notionPageId: data.id,
    title: extractTitle(props.Title),
    status: extractSelect(props.Status),
    priority: extractSelect(props.Priority),
    layer: extractSelect(props.Layer),
    dueDate: extractDate(props["Due Date"]),
    notes: extractRichText(props.Notes),
  };
}

export async function createTask(
  title: string,
  layer: string,
  priority: string,
  notes?: string
): Promise<NotionTask> {
  const config = getConfig();
  const properties: any = {
    Title: { title: [{ text: { content: title } }] },
    Status: { select: { name: "Todo" } },
    Priority: { select: { name: priority || "P3 Normal" } },
    Layer: { select: { name: layer } },
  };
  if (notes) {
    properties.Notes = { rich_text: [{ text: { content: notes } }] };
  }

  const data = await notionRequest("POST", "/pages", {
    parent: { database_id: config.notionDbTasks },
    properties,
  });

  const props = data.properties;
  return {
    notionPageId: data.id,
    title: extractTitle(props.Title),
    status: extractSelect(props.Status),
    priority: extractSelect(props.Priority),
    layer: extractSelect(props.Layer),
    dueDate: extractDate(props["Due Date"]),
    notes: extractRichText(props.Notes),
  };
}

// ============================================================
// Calendar
// ============================================================

export interface NotionCalendarEvent {
  notionPageId: string;
  title: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  type: string;
  description: string;
  location: string;
}

export async function queryCalendarEvents(): Promise<NotionCalendarEvent[]> {
  const config = getConfig();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sevenDaysOut = new Date(today);
  sevenDaysOut.setDate(sevenDaysOut.getDate() + 7);

  const data = await notionRequest("POST", `/databases/${config.notionDbCalendar}/query`, {
    filter: {
      and: [
        { property: "Date", date: { on_or_after: today.toISOString().split("T")[0] } },
        { property: "Date", date: { before: sevenDaysOut.toISOString().split("T")[0] } },
      ],
    },
    sorts: [{ property: "Date", direction: "ascending" }],
    page_size: 100,
  });

  return (data.results || []).map((page: any) => {
    const props = page.properties;
    const dateObj = props.Date?.date;
    return {
      notionPageId: page.id,
      title: extractTitle(props.Title),
      startDate: dateObj?.start || "",
      endDate: dateObj?.end || "",
      allDay: props["All Day"]?.checkbox === true,
      type: extractSelect(props.Type),
      description: extractRichText(props.Description),
      location: extractRichText(props.Location),
    };
  });
}

// ============================================================
// Health
// ============================================================

export interface NotionHealthInput {
  mood: number;
  energy: number;
  sleepHours: number;
  sleepQuality: number;
  notes: string;
  loggedAt: string;
}

export async function createHealthEntry(entry: NotionHealthInput): Promise<string> {
  const config = getConfig();
  const title = `Health Log ${entry.loggedAt.replace("T", " ").slice(0, 16)}`;

  const properties: any = {
    Title: { title: [{ text: { content: title } }] },
    Mood: { number: entry.mood },
    Energy: { number: entry.energy },
    "Sleep Hours": { number: entry.sleepHours },
    "Sleep Quality": { number: entry.sleepQuality },
    "Logged At": { date: { start: entry.loggedAt } },
    Source: { select: { name: "Jessica Interface" } },
  };
  if (entry.notes) {
    properties.Notes = { rich_text: [{ text: { content: entry.notes } }] };
  }

  const data = await notionRequest("POST", "/pages", {
    parent: { database_id: config.notionDbHealth },
    properties,
  });

  return data.id;
}

// ============================================================
// Notion property extraction helpers
// ============================================================

function extractTitle(prop: any): string {
  return prop?.title?.[0]?.plain_text || "";
}

function extractSelect(prop: any): string {
  return prop?.select?.name || "";
}

function extractRichText(prop: any): string {
  return (prop?.rich_text || []).map((rt: any) => rt.plain_text).join("") || "";
}

function extractDate(prop: any): string {
  return prop?.date?.start || "";
}
