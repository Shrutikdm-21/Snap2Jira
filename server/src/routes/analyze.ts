import { Router, type Request, type Response } from "express";
import multer from "multer";
import { loadSettings } from "../config.js";
import { analyzeScreenshot } from "../services/groqService.js";
import {
  createJiraIssue,
  attachToJiraIssue,
} from "../services/jiraService.js";

const router = Router();

// Configure multer for in-memory file uploads (max 10MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// POST /api/analyze — analyze screenshot + create Jira ticket
router.post(
  "/",
  upload.single("screenshot"),
  async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res
          .status(400)
          .json({ success: false, error: "No screenshot provided" });
        return;
      }

      const additionalNotes: string = req.body.additionalNotes || "";
      const settings = loadSettings();

      // Validate settings
      if (!settings.groq.apiKey) {
        res.status(400).json({
          success: false,
          error: "Groq API key not configured. Go to Settings to add it.",
        });
        return;
      }

      if (
        !settings.jira.baseUrl ||
        !settings.jira.email ||
        !settings.jira.apiToken ||
        !settings.jira.projectKey
      ) {
        res.status(400).json({
          success: false,
          error:
            "Jira connection not configured. Go to Settings to add your Jira details.",
        });
        return;
      }

      // Step 1: Analyze screenshot with Groq Llama 4 Scout
      const base64Image = file.buffer.toString("base64");
      const analysis = await analyzeScreenshot(
        settings.groq.apiKey,
        base64Image,
        file.mimetype,
        additionalNotes
      );

      // Step 2: Create Jira issue
      const bugReport = {
        ...analysis,
        additionalNotes,
      };

      const jiraResult = await createJiraIssue(
        {
          baseUrl: settings.jira.baseUrl,
          email: settings.jira.email,
          apiToken: settings.jira.apiToken,
          projectKey: settings.jira.projectKey,
          issueType: settings.jira.issueType || "Bug",
        },
        bugReport
      );

      // Step 3: Attach screenshot to the Jira issue
      await attachToJiraIssue(
        {
          baseUrl: settings.jira.baseUrl,
          email: settings.jira.email,
          apiToken: settings.jira.apiToken,
          projectKey: settings.jira.projectKey,
          issueType: settings.jira.issueType || "Bug",
        },
        jiraResult.key,
        file.buffer,
        file.originalname || "screenshot.png"
      );

      res.json({
        success: true,
        message: `Bug ticket created: ${jiraResult.key}`,
        data: {
          issueKey: jiraResult.key,
          issueUrl: jiraResult.url,
          analysis,
        },
      });
    } catch (err: any) {
      console.error("Analyze error:", err);
      let message = "Failed to analyze and create ticket";
      if (err.response?.data) {
        const data = err.response.data;
        const parts: string[] = [];
        if (data.errorMessages && Array.isArray(data.errorMessages) && data.errorMessages.length > 0) {
          parts.push(...data.errorMessages);
        }
        if (data.errors && typeof data.errors === "object") {
          Object.entries(data.errors).forEach(([field, msg]) => {
            parts.push(`${field}: ${msg}`);
          });
        }
        if (data.errorMessage) {
          parts.push(data.errorMessage);
        }
        if (parts.length > 0) {
          message = parts.join(", ");
        } else {
          message = err.message || message;
        }
      } else {
        message = err.message || message;
      }
      res.status(500).json({ success: false, error: message });
    }
  }
);

export default router;
