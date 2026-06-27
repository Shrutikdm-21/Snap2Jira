import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SETTINGS_PATH = path.join(__dirname, "..", "settings.json");

export interface AppSettings {
  jira: {
    projectKey: string;
    email: string;
    apiToken: string;
    baseUrl: string;
    issueType: string;
  };
  groq: {
    apiKey: string;
  };
}

const DEFAULT_SETTINGS: AppSettings = {
  jira: {
    projectKey: "",
    email: "",
    apiToken: "",
    baseUrl: "",
    issueType: "Bug",
  },
  groq: {
    apiKey: "",
  },
};

export function loadSettings(): AppSettings {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      const raw = fs.readFileSync(SETTINGS_PATH, "utf-8");
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error("Failed to load settings:", err);
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: AppSettings): void {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), "utf-8");
}
