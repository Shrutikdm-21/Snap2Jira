import { useState, useEffect } from "react";
import {
  Save,
  Plug,
  Cpu,
  Globe,
  Mail,
  KeyRound,
  FolderKanban,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "../components/StatusToast";
import {
  loadSettings,
  saveSettings,
  testJiraConnection,
  testGroqConnection,
} from "../api/client";

export function SettingsPage() {
  const { showToast } = useToast();

  // Jira fields
  const [projectKey, setProjectKey] = useState("");
  const [email, setEmail] = useState("");
  const [apiToken, setApiToken] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [issueType, setIssueType] = useState("Bug");

  // Groq fields
  const [groqApiKey, setGroqApiKey] = useState("");

  // Loading states
  const [saving, setSaving] = useState(false);
  const [testingJira, setTestingJira] = useState(false);
  const [testingGroq, setTestingGroq] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadSettings()
      .then((res) => {
        if (res.success) {
          const d = res.data;
          setProjectKey(d.jira.projectKey || "");
          setEmail(d.jira.email || "");
          setApiToken(d.jira.apiToken || "");
          setBaseUrl(d.jira.baseUrl || "");
          setIssueType(d.jira.issueType || "Bug");
          setGroqApiKey(d.groq.apiKey || "");
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await saveSettings({
        jira: { projectKey, email, apiToken, baseUrl, issueType },
        groq: { apiKey: groqApiKey },
      });
      if (res.success) {
        showToast("success", "Saved", "Settings saved successfully");
      }
    } catch (err: any) {
      showToast(
        "error",
        "Save Failed",
        err.response?.data?.error || "Could not save settings"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleTestJira() {
    setTestingJira(true);
    try {
      const res = await testJiraConnection({ baseUrl, email, apiToken });
      if (res.success) {
        showToast("success", "Jira Connected", res.message);
      }
    } catch (err: any) {
      showToast(
        "error",
        "Jira Test Failed",
        err.response?.data?.error || "Connection failed"
      );
    } finally {
      setTestingJira(false);
    }
  }

  async function handleTestGroq() {
    setTestingGroq(true);
    try {
      const res = await testGroqConnection({ apiKey: groqApiKey });
      if (res.success) {
        showToast("success", "Groq Connected", res.message);
      }
    } catch (err: any) {
      showToast(
        "error",
        "Groq Test Failed",
        err.response?.data?.error || "Connection failed"
      );
    } finally {
      setTestingGroq(false);
    }
  }

  if (!loaded) {
    return (
      <div className="page">
        <div className="spinner" style={{ margin: "auto" }} />
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page__title">Settings</h1>

      {/* Jira Connection Details */}
      <div className="card settings-section">
        <h2 className="card__title">
          <Plug size={20} className="card__title-icon" />
          Jira Connection Details
        </h2>

        <div className="form-group">
          <label htmlFor="jira-url" className="form-label">
            <Globe size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            Jira URL
          </label>
          <input
            id="jira-url"
            type="url"
            className="form-input"
            placeholder="https://yourorg.atlassian.net"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jira-project" className="form-label">
            <FolderKanban size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            Project Key
          </label>
          <input
            id="jira-project"
            type="text"
            className="form-input"
            placeholder="VWO"
            value={projectKey}
            onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jira-email" className="form-label">
            <Mail size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            Email
          </label>
          <input
            id="jira-email"
            type="email"
            className="form-input"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jira-token" className="form-label">
            <KeyRound size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            API Token
          </label>
          <input
            id="jira-token"
            type="password"
            className="form-input"
            placeholder="Your Jira API token"
            value={apiToken}
            onChange={(e) => setApiToken(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jira-issue-type" className="form-label">
            <AlertTriangle size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            Issue Type
          </label>
          <input
            id="jira-issue-type"
            type="text"
            className="form-input"
            placeholder="Bug"
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
          />
        </div>
      </div>

      {/* Groq API */}
      <div className="card settings-section">
        <h2 className="card__title">
          <Cpu size={20} className="card__title-icon" />
          Groq API Key
        </h2>

        <div className="form-group">
          <label htmlFor="groq-key" className="form-label">
            <KeyRound size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
            API Key (for Llama 4 Scout)
          </label>
          <input
            id="groq-key"
            type="password"
            className="form-input"
            placeholder="gsk_..."
            value={groqApiKey}
            onChange={(e) => setGroqApiKey(e.target.value)}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="btn-group" style={{ width: "100%" }}>
        <button
          className="btn btn--primary"
          onClick={handleSave}
          disabled={saving}
          style={{ flex: 1 }}
        >
          {saving ? (
            <>
              <span className="spinner" /> Saving...
            </>
          ) : (
            <>
              <Save size={16} /> Save Settings
            </>
          )}
        </button>

        <button
          className="btn btn--secondary"
          onClick={handleTestJira}
          disabled={testingJira}
          style={{ flex: 1 }}
        >
          {testingJira ? (
            <>
              <span className="spinner" /> Testing...
            </>
          ) : (
            <>
              <Plug size={16} /> Test Jira
            </>
          )}
        </button>

        <button
          className="btn btn--success"
          onClick={handleTestGroq}
          disabled={testingGroq}
          style={{ flex: 1 }}
        >
          {testingGroq ? (
            <>
              <span className="spinner" /> Testing...
            </>
          ) : (
            <>
              <Cpu size={16} /> Test Groq
            </>
          )}
        </button>
      </div>
    </div>
  );
}
