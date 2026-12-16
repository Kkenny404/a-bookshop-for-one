import React, { useEffect, useMemo, useState } from "react";
import { bookIngestionService } from "./bookIngestionService";
import { bookRepository } from "./bookRepository";
import { mapConfirmedCandidateToBook } from "./mapConfirmedBook";
import { storeProviderCover } from "./imageAssetStore";
import { ACCEPTED_COVER_IMAGE_TYPES, validateCoverImage } from "./validation";

const EMPTY_CORRECTION = { title: "", author: "", publisher: "", language: "", formatHint: "" };

export default function IngestionPanel({ open, onClose, onBookCreated }) {
  const [image, setImage] = useState(null);
  const [text, setText] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [correction, setCorrection] = useState(EMPTY_CORRECTION);
  const [coverChoice, setCoverChoice] = useState("user_upload");
  const [status, setStatus] = useState("idle");
  const [progressSteps, setProgressSteps] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) return setPreviewUrl("");
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const selectedCandidate = useMemo(
    () => result?.candidates?.[selectedIndex] || null,
    [result, selectedIndex]
  );

  if (!open) return null;

  const analyze = async (event) => {
    event.preventDefault();
    setError("");
    setStatus("analyzing");
    setProgressSteps([image ? "Preparing a smaller analysis image…" : "Searching the catalog…"]);
    try {
      const next = await bookIngestionService.analyze({
        image,
        text,
        onProgress: (stage, extraction) => {
          const message = stage === "preparing"
            ? "Preparing a smaller analysis image…"
            : stage === "identified"
              ? extraction.title
                ? `Found: ${extraction.title}${extraction.author ? ` — ${extraction.author}` : ""}${extraction.cache?.hit ? " (cached)" : ""}`
                : "Cover read. Checking possible matches…"
              : stage === "matching"
                ? "Looking for the best catalog match…"
                : "";
          if (message) setProgressSteps((steps) => steps.includes(message) ? steps : [...steps, message]);
        },
      });
      setResult(next);
      setSelectedIndex(0);
      setCorrection({ ...EMPTY_CORRECTION, ...(next.candidates[0] || next.extraction) });
      setCoverChoice(next.candidates[0]?.coverId ? "open_library" : "user_upload");
      setStatus("review");
    } catch (reason) {
      setError(reason.message || "Could not analyze this cover.");
      setStatus("idle");
    }
  };

  const chooseCandidate = (candidate, index) => {
    setSelectedIndex(index);
    setCorrection({ ...EMPTY_CORRECTION, ...candidate });
    setCoverChoice(candidate.coverId ? "open_library" : "user_upload");
  };

  const confirm = async () => {
    if (!correction.title.trim()) return setError("Confirm or enter a book title first.");
    setStatus("saving");
    setError("");
    try {
      const providerCover = coverChoice === "open_library"
        ? await storeProviderCover(selectedCandidate)
        : null;
      const book = mapConfirmedCandidateToBook({
        candidate: { ...selectedCandidate, ...correction },
        originalText: text,
        imageAsset: result.imageAsset,
        coverAsset: providerCover,
        coverSource: coverChoice,
        extraction: result.extraction,
      });
      const saved = await bookRepository.saveConfirmedBook(book);
      await onBookCreated(saved);
      onClose();
    } catch (reason) {
      setError(reason.message || "Could not save this book.");
      setStatus("review");
    }
  };

  return (
    <div className="ingestion-backdrop" role="presentation">
      <section className="ingestion-panel" role="dialog" aria-modal="true" aria-labelledby="ingestion-title">
        <button className="panel-close" type="button" aria-label="Close book import" onClick={onClose}>×</button>
        <div className="panel-type">Personal library</div>
        <h2 id="ingestion-title">Add one book</h2>
        <p className="ingestion-intro">Upload one clear cover, or enter a title. You will confirm the match before anything is saved.</p>
        <form onSubmit={analyze}>
          <label className="upload-field">
            <span>Cover image</span>
            <input
              type="file"
              accept={ACCEPTED_COVER_IMAGE_TYPES.join(",")}
              onChange={(event) => {
                const file = event.target.files?.[0] || null;
                const validation = validateCoverImage(file);
                setError(validation.ok ? "" : validation.error);
                setImage(validation.ok ? file : null);
              }}
            />
          </label>
          {previewUrl ? <img className="cover-preview" src={previewUrl} alt="Original uploaded book cover" /> : null}
          <label className="text-field">
            <span>Title or personal sentence (optional)</span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="This was my favourite book in high school." />
          </label>
          <button className="primary-action" type="submit" disabled={status === "analyzing" || Boolean(error && !image && !text)}>
            {status === "analyzing" ? "Reading cover…" : "Find candidates"}
          </button>
          {progressSteps.length ? (
            <ol className="ingestion-progress" aria-live="polite">
              {progressSteps.map((step, index) => (
                <li key={step} className={index === progressSteps.length - 1 && status === "analyzing" ? "is-current" : "is-complete"}>{step}</li>
              ))}
            </ol>
          ) : null}
        </form>
        {error ? <div className="ingestion-error" role="alert">{error}</div> : null}
        {result ? (
          <div className="candidate-review">
            <div className="extraction-summary">
              <span>Cover reading</span>
              <strong>{result.extraction.title || "Title not detected"}</strong>
              <span>{result.extraction.author || "Author not detected"}{result.extraction.cache?.hit ? " · cached" : ""}</span>
            </div>
            <div className="panel-type">Confirm candidate</div>
            <div className="candidate-list">
              {result.candidates.map((candidate, index) => (
                <button key={`${candidate.source}-${candidate.sourceId}-${candidate.title}`} type="button" className={index === selectedIndex ? "candidate is-selected" : "candidate"} onClick={() => chooseCandidate(candidate, index)}>
                  {candidate.coverUrl ? <img src={candidate.coverUrl} alt="" /> : <span className="candidate-cover-placeholder" />}
                  <span className="candidate-copy">
                    <strong>{candidate.title}</strong>
                    <span>{candidate.author || "Unknown author"}</span>
                    <small>{[candidate.publisher, candidate.publishDate || candidate.firstPublishYear, candidate.language].filter(Boolean).join(" · ") || candidate.source}</small>
                  </span>
                </button>
              ))}
            </div>
            <div className="correction-grid">
              {[["title", "Title"], ["author", "Author"], ["publisher", "Publisher"], ["language", "Language"], ["formatHint", "Format hint"]].map(([key, label]) => (
                <label key={key}><span>{label}</span><input value={correction[key] || ""} onChange={(event) => setCorrection((current) => ({ ...current, [key]: event.target.value }))} /></label>
              ))}
            </div>
            <fieldset className="cover-choice">
              <legend>Cover for this shelf book</legend>
              <label><input type="radio" name="cover-choice" value="user_upload" checked={coverChoice === "user_upload"} onChange={() => setCoverChoice("user_upload")} disabled={!result.imageAsset} />Use my photo</label>
              <label><input type="radio" name="cover-choice" value="open_library" checked={coverChoice === "open_library"} onChange={() => setCoverChoice("open_library")} disabled={!selectedCandidate?.coverId} />Use matched edition cover</label>
            </fieldset>
            <button className="primary-action" type="button" onClick={confirm} disabled={status === "saving"}>{status === "saving" ? "Saving…" : "Confirm and add to shelf"}</button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
