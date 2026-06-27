import axios, { type AxiosInstance } from "axios";
import FormData from "form-data";

interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
  issueType: string;
}

interface BugReport {
  title: string;
  stepsToReproduce: string;
  expectedBehavior: string;
  actualBehavior: string;
  severity: string;
  additionalDetails: string;
  additionalNotes: string;
}

function createClient(config: JiraConfig): AxiosInstance {
  const auth = Buffer.from(`${config.email}:${config.apiToken}`).toString(
    "base64"
  );
  return axios.create({
    baseURL: config.baseUrl.replace(/\/+$/, ""),
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
  });
}

/**
 * Maps severity string to Jira priority name.
 */
function mapSeverityToPriority(
  severity: string
): "Highest" | "High" | "Medium" | "Low" | "Lowest" {
  switch (severity.toLowerCase()) {
    case "critical":
      return "Highest";
    case "major":
      return "High";
    case "minor":
      return "Medium";
    case "trivial":
      return "Low";
    default:
      return "Medium";
  }
}

function ensureString(val: any): string {
  if (val === undefined || val === null) {
    return "";
  }
  if (Array.isArray(val)) {
    return val.map((item) => String(item)).join("\n");
  }
  if (typeof val === "object") {
    return JSON.stringify(val);
  }
  return String(val);
}

function getAdfParagraph(title: string, value: any) {
  const textVal = ensureString(value).trim();
  if (!textVal) return [];

  return [
    {
      type: "heading",
      attrs: { level: 3 },
      content: [{ type: "text", text: title }],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: textVal }],
    },
  ];
}

/**
 * Creates a Jira issue with the given bug report and returns the issue key.
 * Uses Atlassian Document Format (ADF) for the description.
 */
export async function createJiraIssue(
  config: JiraConfig,
  report: BugReport
): Promise<{ key: string; url: string }> {
  const client = createClient(config);

  // Build ADF description
  const descriptionAdf = {
    version: 1,
    type: "doc",
    content: [
      ...getAdfParagraph("Steps to Reproduce", report.stepsToReproduce),
      ...getAdfParagraph("Expected Behavior", report.expectedBehavior),
      ...getAdfParagraph("Actual Behavior", report.actualBehavior),
      ...getAdfParagraph("Severity", report.severity),
      ...getAdfParagraph("Additional Details", report.additionalDetails),
      ...getAdfParagraph("Tester Notes", report.additionalNotes),
    ],
  };

  if (descriptionAdf.content.length === 0) {
    descriptionAdf.content.push({
      type: "paragraph",
      content: [{ type: "text", text: "No details provided." }],
    });
  }

  const payload = {
    fields: {
      project: { key: config.projectKey },
      summary: report.title,
      description: descriptionAdf,
      issuetype: { name: config.issueType },
      priority: { name: mapSeverityToPriority(report.severity) },
    },
  };

  const response = await client.post("/rest/api/3/issue", payload);
  const issueKey: string = response.data.key;
  const issueUrl = `${config.baseUrl.replace(/\/+$/, "")}/browse/${issueKey}`;

  return { key: issueKey, url: issueUrl };
}

/**
 * Attaches a file to an existing Jira issue.
 */
export async function attachToJiraIssue(
  config: JiraConfig,
  issueKey: string,
  fileBuffer: Buffer,
  filename: string
): Promise<void> {
  const auth = Buffer.from(`${config.email}:${config.apiToken}`).toString(
    "base64"
  );
  const baseUrl = config.baseUrl.replace(/\/+$/, "");

  const form = new FormData();
  form.append("file", fileBuffer, { filename });

  await axios.post(
    `${baseUrl}/rest/api/3/issue/${issueKey}/attachments`,
    form,
    {
      headers: {
        ...form.getHeaders(),
        Authorization: `Basic ${auth}`,
        "X-Atlassian-Token": "no-check",
      },
    }
  );
}

/**
 * Tests the Jira connection by calling the /myself endpoint.
 */
export async function testJiraConnection(
  config: Omit<JiraConfig, "projectKey" | "issueType">
): Promise<{ displayName: string; emailAddress: string }> {
  const auth = Buffer.from(`${config.email}:${config.apiToken}`).toString(
    "base64"
  );
  const baseUrl = config.baseUrl.replace(/\/+$/, "");

  const response = await axios.get(`${baseUrl}/rest/api/3/myself`, {
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
  });

  return {
    displayName: response.data.displayName,
    emailAddress: response.data.emailAddress,
  };
}
