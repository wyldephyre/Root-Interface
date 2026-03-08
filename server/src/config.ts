export interface AppConfig {
  notionApiKey: string;
  notionDbTasks: string;
  notionDbCalendar: string;
  notionDbHealth: string;
  notionDbEmpireStatus: string;
  notionDbCommandLog: string;
  healthAccessRole: string;
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.startsWith("<")) {
    throw new Error(`Missing required environment variable: ${key}. Update server/.env before running.`);
  }
  return value;
}

let _config: AppConfig | null = null;

export function loadConfig(): AppConfig {
  if (_config) return _config;
  _config = {
    notionApiKey: requireEnv("NOTION_API_KEY"),
    notionDbTasks: requireEnv("NOTION_DB_TASKS"),
    notionDbCalendar: requireEnv("NOTION_DB_CALENDAR"),
    notionDbHealth: requireEnv("NOTION_DB_HEALTH"),
    notionDbEmpireStatus: requireEnv("NOTION_DB_EMPIRE_STATUS"),
    notionDbCommandLog: requireEnv("NOTION_DB_COMMAND_LOG"),
    healthAccessRole: process.env["HEALTH_ACCESS_ROLE"] || "HealthAccess",
  };
  return _config;
}

export function getConfig(): AppConfig {
  if (!_config) throw new Error("Config not loaded. Call loadConfig() first.");
  return _config;
}
