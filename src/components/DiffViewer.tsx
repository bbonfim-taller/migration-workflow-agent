import { useState } from "react";
import { Copy, Check, FileCode2, Columns, Code } from "lucide-react";

interface DiffViewerProps {
  originalPath?: string;
  originalContent?: string;
  migratedPath: string;
  migratedContent: string;
}

export default function DiffViewer({
  originalPath,
  originalContent,
  migratedPath,
  migratedContent,
}: DiffViewerProps) {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"side-by-side" | "migrated">("side-by-side");

  const handleCopy = () => {
    navigator.clipboard.writeText(migratedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasOriginal = originalContent !== undefined && originalContent.trim().length > 0;
  const origLines = hasOriginal ? originalContent!.split("\n") : [];
  const migLines = migratedContent.split("\n");

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-950 text-gray-200 font-mono text-xs shadow-md flex flex-col h-full" id="diff-viewer">
      {/* Header bar with controls */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between" id="diff-viewer-header">
        <div className="flex items-center space-x-2">
          <FileCode2 className="h-4 w-4 text-indigo-400" />
          <span className="font-semibold text-gray-200">{migratedPath}</span>
          {hasOriginal && migratedPath !== originalPath && (
            <span className="text-gray-500 text-[10px]">
              (renamed from <span className="underline">{originalPath}</span>)
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2" id="diff-viewer-actions">
          {hasOriginal && (
            <div className="bg-gray-800 p-0.5 rounded-lg flex border border-gray-700" id="diff-toggle-group">
              <button
                onClick={() => setViewMode("side-by-side")}
                className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer flex items-center space-x-1 ${
                  viewMode === "side-by-side" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"
                }`}
                id="diff-btn-side-by-side"
              >
                <Columns className="h-3 w-3" />
                <span className="hidden sm:inline">Side-by-Side</span>
              </button>
              <button
                onClick={() => setViewMode("migrated")}
                className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer flex items-center space-x-1 ${
                  viewMode === "migrated" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"
                }`}
                id="diff-btn-migrated"
              >
                <Code className="h-3 w-3" />
                <span className="hidden sm:inline">Migrated Code</span>
              </button>
            </div>
          )}

          <button
            onClick={handleCopy}
            className="px-2.5 py-1.5 bg-gray-800 hover:bg-gray-750 text-gray-200 hover:text-white border border-gray-700 rounded-lg text-[11px] font-medium transition-all shadow-2xs cursor-pointer flex items-center space-x-1 active:scale-95"
            id="diff-copy-code-btn"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy Code"}</span>
          </button>
        </div>
      </div>

      {/* Code body view rendering */}
      <div className="flex-1 overflow-auto max-h-[500px]" id="diff-viewer-body">
        {viewMode === "side-by-side" && hasOriginal ? (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-800 min-w-[700px] md:min-w-0" id="diff-split-cols">
            {/* Original column */}
            <div className="p-4 bg-gray-950/40" id="diff-col-original">
              <div className="text-[10px] text-rose-400 uppercase font-bold tracking-wider mb-2 pb-1.5 border-b border-gray-900 flex items-center justify-between">
                <span>Original Code ({originalPath})</span>
                <span className="bg-rose-950/50 text-rose-300 px-1.5 py-0.5 rounded font-mono font-medium lowercase">
                  {origLines.length} lines
                </span>
              </div>
              <pre className="overflow-x-auto whitespace-pre leading-relaxed select-text" style={{ fontFamily: 'Consolas, monospace' }}>
                {origLines.map((line, i) => (
                  <div key={i} className="flex hover:bg-gray-900/60 transition-colors">
                    <span className="w-8 text-gray-600 text-right pr-3 select-none">{i + 1}</span>
                    <span className="text-gray-300 font-mono">{line || " "}</span>
                  </div>
                ))}
              </pre>
            </div>

            {/* Migrated column */}
            <div className="p-4 bg-gray-950" id="diff-col-migrated">
              <div className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider mb-2 pb-1.5 border-b border-gray-900 flex items-center justify-between">
                <span>Migrated Code ({migratedPath})</span>
                <span className="bg-emerald-950/50 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-medium lowercase">
                  {migLines.length} lines
                </span>
              </div>
              <pre className="overflow-x-auto whitespace-pre leading-relaxed select-text" style={{ fontFamily: 'Consolas, monospace' }}>
                {migLines.map((line, i) => {
                  // Basic client side visual highlight if line looks newly modified or contains typical changes
                  const isNewHook = line.includes("useState") || line.includes("useEffect") || line.includes("useRef") || line.includes("import {");
                  const rowBg = isNewHook ? "bg-emerald-950/20 text-emerald-100" : "text-gray-200";

                  return (
                    <div key={i} className={`flex hover:bg-gray-900/60 transition-all ${rowBg}`}>
                      <span className="w-8 text-gray-600 text-right pr-3 select-none">{i + 1}</span>
                      <span className="font-mono">{line || " "}</span>
                    </div>
                  );
                })}
              </pre>
            </div>
          </div>
        ) : (
          /* Plain full-width migrated code view */
          <div className="p-4" id="diff-col-plain">
            <pre className="overflow-x-auto whitespace-pre leading-relaxed select-text" style={{ fontFamily: 'Consolas, monospace' }}>
              {migLines.map((line, i) => (
                <div key={i} className="flex hover:bg-gray-900/50 transition-colors">
                  <span className="w-10 text-gray-600 text-right pr-4 select-none">{i + 1}</span>
                  <span className="text-gray-200">{line || " "}</span>
                </div>
              ))}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
