import { useState } from "react";
import { processPdf } from "./lib/scan";

export default function App() {
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [result, setResult] = useState<string>();
  const [hovering, setHovering] = useState(false);
  const [fileName, setFileName] = useState("scan.pdf");

  const acceptingFile = !result && !message;

  const onFiles = (files: FileList | File[] | null) => {
    setError(undefined);
    setMessage(undefined);
    setResult(undefined);
    setHovering(false);
    if (!files || files.length < 1) return;
    if (files.length > 1) {
      setError("Multiple files selected, please select only one");
      return;
    }
    const file = files[0];
    processPdf(file, setMessage)
      .then((url) => {
        setMessage(undefined);
        setResult(url);
        setFileName(file.name.replace(/\.pdf$/i, "") + " scanned.pdf");
      })
      .catch((err) => {
        setMessage(undefined);
        console.error(err);
        setError(
          typeof err === "string"
            ? err
            : "The file is not a valid PDF document, or is too big to process.",
        );
      });
  };

  return (
    <div className="App">
      <div className="container">
        <h1>PDF scanner</h1>
        <p>
          Make a PDF look like a real scan. Upload a PDF below and the fake
          scanner does the rest. Documents never leave your computer.
        </p>
      </div>
      <div
        id="drop_zone"
        onDrop={(e) => {
          e.preventDefault();
          onFiles(e.dataTransfer.files);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={() => acceptingFile && setHovering(true)}
        onDragLeave={() => setHovering(false)}
      >
        <div style={{ backgroundColor: hovering ? "#EEEEEE" : "#E0E0E0" }}>
          <div className="container">
            {acceptingFile && (
              <>
                {!hovering && (
                  <label className="button">
                    Choose file
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      hidden
                      onChange={(e) => onFiles(e.target.files)}
                    />
                  </label>
                )}
                {hovering && <p>Drop your file here!</p>}
                {error && <p className="upload_error">Error: {error}</p>}
                <p className="upload_subtitle">
                  Max 10 pages recommended.
                </p>
              </>
            )}
            {message && (
              <>
                <div className="loader" />
                <p>{message}</p>
              </>
            )}
            {result && (
              <>
                <h2>Finished scanning document!</h2>
                <a className="button" href={result} download={fileName}>
                  Download
                </a>
                <embed src={result} width={800} height={800} />
                <button
                  className="button button-overwrite"
                  onClick={() => {
                    setError(undefined);
                    setResult(undefined);
                    setMessage(undefined);
                  }}
                >
                  Start over
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="container">
        <h2>Is my data secure?</h2>
        <p>
          All processing runs in your browser. Your PDF never leaves your
          computer. Use this tool at your own risk and follow local laws.
        </p>
      </div>
    </div>
  );
}
