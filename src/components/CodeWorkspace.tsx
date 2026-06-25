import React, { useState } from "react";
import { Plus, Trash2, Code2, Sparkles, FolderCode, Play, Terminal, Zap } from "lucide-react";
import { MigrationFile } from "../types";
import { MIGRATION_SAMPLES } from "../samples";

interface CodeWorkspaceProps {
  sourceFiles: MigrationFile[];
  setSourceFiles: (files: MigrationFile[]) => void;
  sourceFramework: string;
  setSourceFramework: (framework: string) => void;
  targetFramework: string;
  setTargetFramework: (framework: string) => void;
  onStartInteractive: () => void;
  onStartOneShot: () => void;
  isLoading: boolean;
}

const COMMON_SOURCE_FRAMEWORKS = [
  "React (Class Components)",
  "Express CJS (JavaScript)",
  "Python (Flask)",
  "Vue 2 Options API",
  "AngularJS (v1.x)",
  "Plain JavaScript ES5",
];

const COMMON_TARGET_FRAMEWORKS = [
  "React (Hooks)",
  "Express ES Modules & TS",
  "FastAPI",
  "Vue 3 Composition API (TS)",
  "Angular (v18+ TypeScript)",
  "Modern ES6+ / TypeScript",
];

export default function CodeWorkspace({
  sourceFiles,
  setSourceFiles,
  sourceFramework,
  setSourceFramework,
  targetFramework,
  setTargetFramework,
  onStartInteractive,
  onStartOneShot,
  isLoading,
}: CodeWorkspaceProps) {
  const [newFilePath, setNewFilePath] = useState("");
  const [activeFileIdx, setActiveFileIdx] = useState(0);

  // File management
  const handleAddFile = () => {
    if (!newFilePath.trim()) return;
    // Prevent duplicates
    const path = newFilePath.trim();
    if (sourceFiles.some((f) => f.path === path)) {
      alert("A file with this path already exists in your workspace.");
      return;
    }
    const updated = [...sourceFiles, { path, content: "" }];
    setSourceFiles(updated);
    setActiveFileIdx(updated.length - 1);
    setNewFilePath("");
  };

  const handleDeleteFile = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sourceFiles.length <= 1) {
      alert("Your workspace must contain at least one file.");
      return;
    }
    const updated = sourceFiles.filter((_, i) => i !== idx);
    setSourceFiles(updated);
    setActiveFileIdx(Math.max(0, idx - 1));
  };

  const handleUpdateFileContent = (content: string) => {
    const updated = [...sourceFiles];
    updated[activeFileIdx].content = content;
    setSourceFiles(updated);
  };

  const loadSample = (sampleIndex: number) => {
    const sample = MIGRATION_SAMPLES[sampleIndex];
    setSourceFramework(sample.sourceFramework);
    setTargetFramework(sample.targetFramework);
    setSourceFiles(sample.files.map((f) => ({ path: f.path, content: f.content })));
    setActiveFileIdx(0);
  };

  const currentFile = sourceFiles[activeFileIdx] || null;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col space-y-6" id="code-workspace-card">
      
      {/* 1. SETUP HEADLINE */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100" id="workspace-headline-box">
        <div>
          <h2 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
            <FolderCode className="h-5 w-5 text-indigo-600" />
            <span>Workspace Setup</span>
          </h2>
          <p className="text-xs text-gray-500">Configure framework tracks, sample bundles, or import custom source trees.</p>
        </div>
      </div>

      {/* 2. PREMIUM MIGRATION BUNDLES */}
      <div className="space-y-2.5" id="bundles-section">
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
          Load Preconfigured Migration Bundles
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" id="bundles-grid">
          {MIGRATION_SAMPLES.map((sample, idx) => (
            <button
              key={idx}
              onClick={() => loadSample(idx)}
              disabled={isLoading}
              className="p-3 bg-gray-50 hover:bg-indigo-50/50 border border-gray-200 hover:border-indigo-200 rounded-xl text-left transition-all cursor-pointer flex flex-col space-y-1 group"
              id={`bundle-btn-${idx}`}
            >
              <span className="text-xs font-bold text-gray-900 group-hover:text-indigo-900 transition-colors">
                {sample.name}
              </span>
              <p className="text-[10px] text-gray-500 line-clamp-2 leading-relaxed">
                {sample.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 3. SET FRAMEWORK TRACKS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2" id="frameworks-setup-grid">
        {/* Source framework */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
            Source Tech Stack
          </label>
          <div className="relative">
            <input
              type="text"
              value={sourceFramework}
              onChange={(e) => setSourceFramework(e.target.value)}
              placeholder="e.g. React (Class Components)"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-hidden transition-all shadow-2xs"
              list="source-framework-suggestions"
              id="source-framework-input"
            />
            <datalist id="source-framework-suggestions">
              {COMMON_SOURCE_FRAMEWORKS.map((f, i) => (
                <option key={i} value={f} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Target framework */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
            Target Tech Stack
          </label>
          <div className="relative">
            <input
              type="text"
              value={targetFramework}
              onChange={(e) => setTargetFramework(e.target.value)}
              placeholder="e.g. React (Hooks)"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-hidden transition-all shadow-2xs"
              list="target-framework-suggestions"
              id="target-framework-input"
            />
            <datalist id="target-framework-suggestions">
              {COMMON_TARGET_FRAMEWORKS.map((f, i) => (
                <option key={i} value={f} />
              ))}
            </datalist>
          </div>
        </div>
      </div>

      {/* 4. WORKSPACE VIRTUAL FILES SYSTEM */}
      <div className="space-y-3 pt-2" id="workspace-vfs-section">
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
          Source Codebase Files Tree
        </span>

        {/* VFS Tabs & File adder row */}
        <div className="flex flex-col lg:flex-row gap-3" id="vfs-setup-row">
          {/* File adder */}
          <div className="flex items-center space-x-2 shrink-0 lg:max-w-xs w-full" id="add-file-container">
            <input
              type="text"
              placeholder="src/components/Sidebar.jsx"
              value={newFilePath}
              onChange={(e) => setNewFilePath(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddFile()}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-hidden transition-all shadow-2xs"
              id="add-file-input"
            />
            <button
              onClick={handleAddFile}
              className="px-3 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              id="add-file-submit-btn"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* File Tabs List */}
          <div className="flex-1 flex items-center gap-1.5 overflow-x-auto pb-1" id="vfs-tabs-container">
            {sourceFiles.map((file, idx) => {
              const isTabActive = idx === activeFileIdx;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveFileIdx(idx)}
                  className={`flex items-center space-x-2 px-3 py-2 border rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                    isTabActive
                      ? "bg-white border-indigo-600 text-indigo-700 font-bold shadow-2xs"
                      : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                  }`}
                  id={`file-tab-${idx}`}
                >
                  <Code2 className={`h-3.5 w-3.5 ${isTabActive ? "text-indigo-600" : "text-gray-400"}`} />
                  <span className="truncate max-w-[120px]" title={file.path}>
                    {file.path.split("/").pop()}
                  </span>
                  <span
                    onClick={(e) => handleDeleteFile(idx, e)}
                    className="p-0.5 hover:bg-gray-200 hover:text-rose-600 rounded-md transition-colors"
                    title="Remove file"
                  >
                    <Trash2 className="h-3 w-3" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Editor Area */}
        {currentFile && (
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50 flex flex-col min-h-[300px]" id="workspace-editor-panel">
            {/* Toolbar */}
            <div className="bg-gray-100 border-b border-gray-200 px-4 py-2 flex items-center justify-between text-[11px] text-gray-500 font-mono">
              <span>Path: {currentFile.path}</span>
              <span>{currentFile.content.split("\n").length} Lines</span>
            </div>

            {/* Textarea */}
            <textarea
              value={currentFile.content}
              onChange={(e) => handleUpdateFileContent(e.target.value)}
              placeholder={`// Write or paste your raw ${sourceFramework} source code here...`}
              className="flex-1 p-4 font-mono text-xs text-gray-800 bg-white border-none resize-none focus:ring-0 outline-hidden min-h-[260px] leading-relaxed overflow-x-auto"
              style={{
                lineHeight: "1.5rem",
                fontFamily: 'Consolas, "Fira Code", "JetBrains Mono", monospace',
              }}
              id="workspace-file-editor"
            />
          </div>
        )}
      </div>

      {/* 5. COGNITIVE PATTERN TRIGGER CTA ROW */}
      <div className="border-t border-gray-100 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4" id="workspace-actions-row">
        <div className="text-xs text-gray-500 leading-normal font-sans text-center sm:text-left">
          <span className="font-semibold text-indigo-600">Cognitive Agent:</span> Forms plans, tracks state transitions, and validates results against compiler bounds.
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto" id="execution-btns-container">
          {/* Interactive Agent flow trigger */}
          <button
            onClick={onStartInteractive}
            disabled={isLoading || sourceFiles.some((f) => !f.content.trim())}
            className={`flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-5 py-3 rounded-xl font-bold text-sm border transition-all ${
              isLoading || sourceFiles.some((f) => !f.content.trim())
                ? "bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed"
                : "bg-white hover:bg-indigo-50/50 border-indigo-200 hover:border-indigo-300 text-indigo-700 cursor-pointer shadow-2xs active:scale-98"
            }`}
            id="start-interactive-btn"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>Interactive Guide</span>
          </button>

          {/* One Shot fully automated migration trigger */}
          <button
            onClick={onStartOneShot}
            disabled={isLoading || sourceFiles.some((f) => !f.content.trim())}
            className={`flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-6 py-3 rounded-xl font-bold text-sm transition-all text-white ${
              isLoading || sourceFiles.some((f) => !f.content.trim())
                ? "bg-gray-200 text-gray-400 border border-gray-300 cursor-not-allowed"
                : "bg-gray-950 hover:bg-gray-900 cursor-pointer shadow-xs active:scale-98"
            }`}
            id="start-oneshot-btn"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Automate Full Scan</span>
          </button>
        </div>
      </div>

    </div>
  );
}
