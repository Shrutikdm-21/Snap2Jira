import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, ImageIcon, Trash2 } from "lucide-react";

interface DropZoneProps {
  file: File | null;
  preview: string | null;
  onFileDrop: (file: File, preview: string) => void;
  onRemove: () => void;
}

export function DropZone({ file, preview, onFileDrop, onRemove }: DropZoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        const f = acceptedFiles[0];
        const url = URL.createObjectURL(f);
        onFileDrop(f, url);
      }
    },
    [onFileDrop]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: !!file,
  });

  function formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  return (
    <div
      {...getRootProps()}
      className={`dropzone${isDragActive ? " dropzone--active" : ""}${file ? " dropzone--has-file" : ""}`}
    >
      <input {...getInputProps()} />

      {file && preview ? (
        <div className="dropzone__preview">
          <img
            src={preview}
            alt="Screenshot preview"
            className="dropzone__preview-img"
          />
          <div className="dropzone__preview-info">
            <span className="dropzone__preview-name">
              <ImageIcon size={14} />
              {file.name} ({formatSize(file.size)})
            </span>
            <button
              type="button"
              className="dropzone__remove-btn"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              <Trash2 size={12} />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="dropzone__content">
          <Upload size={48} className="dropzone__icon" />
          <p className="dropzone__text">
            {isDragActive ? "Drop your screenshot here..." : "Drag & Drop"}
          </p>
          <p className="dropzone__subtext">
            or click to browse · PNG, JPG, GIF · Max 10MB
          </p>
        </div>
      )}
    </div>
  );
}
