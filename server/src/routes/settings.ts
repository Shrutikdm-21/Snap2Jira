import { Router, type Request, type Response } from "express";
import { loadSettings, saveSettings, type AppSettings } from "../config.js";
import { testJiraConnection } from "../services/jiraService.js";
import { testGroqConnection } from "../services/groqService.js";

const router = Router();

// GET /api/settings — load saved settings (mask sensitive fields)
router.get("/", (_req: Request, res: Response) => {
  try {
    const settings = loadSettings();
    // Return settings with masked tokens for display
    res.json({
      success: true,
      data: {
        jira: {
          ...settings.jira,
          apiToken: settings.jira.apiToken ? "••••••••" : "",
        },
        groq: {
          apiKey: settings.groq.apiKey ? "••••••••" : "",
        },
      },
      // Also return raw data to indicate which fields have values
      hasJiraToken: !!settings.jira.apiToken,
      hasGroqKey: !!settings.groq.apiKey,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to load settings" });
  }
});

// POST /api/settings — save settings
router.post("/", (req: Request, res: Response) => {
  try {
    const incoming = req.body as Partial<AppSettings>;
    const current = loadSettings();

    // Merge — if masked values are sent back, keep the existing ones
    const merged: AppSettings = {
      jira: {
        projectKey: incoming.jira?.projectKey ?? current.jira.projectKey,
        email: incoming.jira?.email ?? current.jira.email,
        apiToken:
          incoming.jira?.apiToken && incoming.jira.apiToken !== "••••••••"
            ? incoming.jira.apiToken
            : current.jira.apiToken,
        baseUrl: incoming.jira?.baseUrl ?? current.jira.baseUrl,
        issueType: incoming.jira?.issueType ?? current.jira.issueType,
      },
      groq: {
        apiKey:
          incoming.groq?.apiKey && incoming.groq.apiKey !== "••••••••"
            ? incoming.groq.apiKey
            : current.groq.apiKey,
      },
    };

    saveSettings(merged);
    res.json({ success: true, message: "Settings saved successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to save settings" });
  }
});

// POST /api/settings/test-jira — test Jira connection
router.post("/test-jira", async (req: Request, res: Response) => {
  try {
    const { baseUrl, email, apiToken } = req.body;

    // Use provided values, or fall back to saved settings
    const settings = loadSettings();
    const config = {
      baseUrl: baseUrl || settings.jira.baseUrl,
      email: email || settings.jira.email,
      apiToken:
        apiToken && apiToken !== "••••••••"
          ? apiToken
          : settings.jira.apiToken,
    };

    if (!config.baseUrl || !config.email || !config.apiToken) {
      res.status(400).json({
        success: false,
        error: "Missing Jira connection details (URL, email, API token)",
      });
      return;
    }

    const user = await testJiraConnection(config);
    res.json({
      success: true,
      message: `Connected as ${user.displayName} (${user.emailAddress})`,
    });
  } catch (err: any) {
    const message =
      err.response?.status === 401
        ? "Authentication failed — check email and API token"
        : err.response?.status === 404
          ? "Jira URL not found — check the base URL"
          : err.message || "Connection failed";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /api/settings/test-groq — test Groq connection
router.post("/test-groq", async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    const settings = loadSettings();
    const key =
      apiKey && apiKey !== "••••••••" ? apiKey : settings.groq.apiKey;

    if (!key) {
      res
        .status(400)
        .json({ success: false, error: "Missing Groq API key" });
      return;
    }

    await testGroqConnection(key);
    res.json({
      success: true,
      message: "Groq connection successful — Llama 4 Scout is ready",
    });
  } catch (err: any) {
    const message =
      err.status === 401
        ? "Invalid API key"
        : err.message || "Connection failed";
    res.status(400).json({ success: false, error: message });
  }
});

export default router;
