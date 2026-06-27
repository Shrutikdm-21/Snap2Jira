import { useState } from "react";
import { Send, ExternalLink, Sparkles } from "lucide-react";
import { DropZone } from "../components/DropZone";
import { useToast } from "../components/StatusToast";
import { analyzeAndPush } from "../api/client";

interface AnalysisResult {
  issueKey: string;
  issueUrl: string;
  analysis: {
    title: string;
    stepsToReproduce: string;
    expectedBehavior: string;
    actualBehavior: string;
    severity: string;
    additionalDetails: string;
  };
}

export function BugReportPage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  function handleFileDrop(f: File, previewUrl: string) {
    setFile(f);
    setPreview(previewUrl);
    setResult(null);
  }

  function handleRemove() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setResult(null);
  }

  async function handleAnalyze() {
    if (!file) {
      showToast("error", "No Screenshot", "Please drop a screenshot first.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await analyzeAndPush(file, notes);
      if (res.success) {
        setResult(res.data);
        showToast(
          "success",
          "Ticket Created!",
          `${res.data.issueKey} has been created in Jira`
        );
      } else {
        showToast("error", "Failed", res.error || "Something went wrong");
      }
    } catch (err: any) {
      const message =
        err.response?.data?.error || err.message || "Failed to analyze";
      showToast("error", "Error", message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <DropZone
        file={file}
        preview={preview}
        onFileDrop={handleFileDrop}
        onRemove={handleRemove}
      />

      <div className="card" style={{ marginTop: "var(--space-lg)" }}>
        <div className="form-group">
          <label htmlFor="additional-notes" className="form-label">
            Additional Notes
          </label>
          <textarea
            id="additional-notes"
            className="form-textarea"
            placeholder="Describe what you were doing when the bug occurred, any context or steps..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />
        </div>
      </div>

      <button
        className="btn btn--primary btn--full"
        onClick={handleAnalyze}
        disabled={loading || !file}
      >
        {loading ? (
          <>
            <span className="spinner" />
            Analyzing & Creating Ticket...
          </>
        ) : (
          <>
            <Sparkles size={18} />
            Analyze and push to Jira
          </>
        )}
      </button>

      {result && (
        <div className="result-card">
          <div className="result-card__header">
            <Send size={18} />
            Jira Ticket Created Successfully
          </div>

          <a
            href={result.issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="result-card__link"
          >
            <ExternalLink size={14} />
            {result.issueKey} — Open in Jira
          </a>

          <div className="divider" />

          <div className="result-card__field">
            <div className="result-card__field-label">Title</div>
            <div className="result-card__field-value">
              {result.analysis.title}
            </div>
          </div>

          <div className="result-card__field">
            <div className="result-card__field-label">Severity</div>
            <div className="result-card__field-value">
              {result.analysis.severity}
            </div>
          </div>

          <div className="result-card__field">
            <div className="result-card__field-label">Steps to Reproduce</div>
            <div className="result-card__field-value">
              {result.analysis.stepsToReproduce}
            </div>
          </div>

          <div className="result-card__field">
            <div className="result-card__field-label">Expected Behavior</div>
            <div className="result-card__field-value">
              {result.analysis.expectedBehavior}
            </div>
          </div>

          <div className="result-card__field">
            <div className="result-card__field-label">Actual Behavior</div>
            <div className="result-card__field-value">
              {result.analysis.actualBehavior}
            </div>
          </div>

          <div className="result-card__field">
            <div className="result-card__field-label">Additional Details</div>
            <div className="result-card__field-value">
              {result.analysis.additionalDetails}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
