import { useState } from "react";
import {
  Sparkles,
  Zap,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Code,
  ShieldCheck,
  Play,
  FileCode2,
  Check,
  ChevronDown,
  ChevronUp,
  Sliders,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import {
  MigrationState,
  MigrationStep,
  MigrationAnalysis,
  MigrationVerification,
  MigrationFile,
} from "../types";
import DiffViewer from "./DiffViewer";

interface MigrationWorkflowViewProps {
  state: MigrationState;
  sourceFramework: string;
  targetFramework: string;
  onApprovePlan: () => void;
  onExecuteNextStep: () => void;
  onExecuteStep: (stepId: string) => void;
  onRollbackStep: (stepId: string) => void;
  onVerifyMigration: () => void;
  onRestart: () => void;
  isLoading: boolean;
  isInteractiveMode: boolean;
}

export default function MigrationWorkflowView({
  state,
  sourceFramework,
  targetFramework,
  onApprovePlan,
  onExecuteNextStep,
  onExecuteStep,
  onRollbackStep,
  onVerifyMigration,
  onRestart,
  isLoading,
  isInteractiveMode,
}: MigrationWorkflowViewProps) {
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [planApproved, setPlanApproved] = useState(false);

  // Phases tracker list
  const PHASES = [
    { key: "analysis", label: "Analysis Phase", desc: "Evaluate original codebase" },
    { key: "planning", label: "Planning Phase", desc: "Form step-by-step timeline" },
    { key: "execution", label: "Execution Phase", desc: "Incremental code mutation" },
    { key: "verification", label: "Verification Phase", desc: "Compliance & QA review" },
  ];

  // Map phase string to index for state calculations
  const phaseOrder = ["analysis", "planning", "execution", "verification", "completed"];
  const currentPhaseIdx = phaseOrder.indexOf(state.phase);

  const getPhaseStatus = (phaseKey: string) => {
    const phaseIdx = phaseOrder.indexOf(phaseKey);
    if (state.phase === "completed" || currentPhaseIdx > phaseIdx) {
      return "completed";
    }
    if (state.phase === phaseKey) {
      return "active";
    }
    return "pending";
  };

  const currentFile = state.migratedFiles[selectedFileIdx] || state.sourceFiles[selectedFileIdx] || null;

  return (
    <div className="space-y-6" id="workflow-view-container">
      {/* 1. PROGRESS BAR RAIL */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs" id="workflow-phases-rail">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4" id="phases-grid">
          {PHASES.map((p, idx) => {
            const status = getPhaseStatus(p.key);
            return (
              <div
                key={p.key}
                className={`flex items-start space-x-3 p-3 rounded-xl border transition-all ${
                  status === "completed"
                    ? "bg-emerald-50/40 border-emerald-100 text-emerald-950"
                    : status === "active"
                    ? "bg-indigo-50 border-indigo-200 text-indigo-950 ring-2 ring-indigo-50"
                    : "bg-gray-50 border-gray-100 text-gray-400"
                }`}
                id={`phase-card-${p.key}`}
              >
                <div
                  className={`p-1.5 rounded-lg shrink-0 ${
                    status === "completed"
                      ? "bg-emerald-500 text-white"
                      : status === "active"
                      ? "bg-indigo-600 text-white animate-pulse"
                      : "bg-gray-200 text-gray-400"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold tracking-wider uppercase block opacity-60">
                    Step {idx + 1}
                  </span>
                  <span className="text-xs font-bold block">{p.label}</span>
                  <span className="text-[10px] opacity-75 truncate block">{p.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. DYNAMIC WORKSPACE BODY CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="workflow-split-layout">
        
        {/* LEFT COLUMN: ANALYSIS SPECS, PLANNING TREE & FLOW CONTROL */}
        <div className="lg:col-span-1 space-y-6" id="workflow-left-panel">
          
          {/* FLOW MONITOR CARD */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs flex flex-col space-y-4" id="workflow-flow-monitor">
            <div id="monitor-heading">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block">
                Workflow Controller
              </span>
              <h3 className="text-sm font-bold text-gray-900 mt-1">
                {state.phase === "completed" ? "Migration Complete!" : `Active: ${state.phase.toUpperCase()}`}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {isInteractiveMode
                  ? "Interactive Human-In-The-Loop approval enabled."
                  : "One-shot auto-migration track."}
              </p>
            </div>

            {/* General progress info */}
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 flex items-center justify-between text-xs font-medium" id="monitor-status-box">
              <span className="text-gray-500">Completed Steps:</span>
              <span className="font-mono text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-100 shadow-2xs">
                {state.plan.filter((s) => s.status === "completed").length} / {state.plan.length}
              </span>
            </div>

            {/* FLOW ACTIONS */}
            <div className="flex flex-col space-y-2 pt-1" id="monitor-actions">
              {state.phase === "analysis" && (
                <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-center space-y-2">
                  <p className="text-xs text-indigo-900 leading-normal">
                    The agent has scanned the workspace to isolate key structures and breaking boundaries.
                  </p>
                </div>
              )}

              {state.phase === "planning" && isInteractiveMode && !planApproved && (
                <button
                  onClick={() => {
                    setPlanApproved(true);
                    onApprovePlan();
                  }}
                  disabled={isLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-98 flex items-center justify-center space-x-1.5"
                  id="approve-plan-btn"
                >
                  <Check className="h-4 w-4" />
                  <span>Approve & Lock Plan</span>
                </button>
              )}

              {state.phase === "execution" && isInteractiveMode && (
                <button
                  onClick={onExecuteNextStep}
                  disabled={isLoading || state.plan.every((s) => s.status === "completed")}
                  className="w-full bg-gray-950 hover:bg-gray-900 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-98 flex items-center justify-center space-x-1.5"
                  id="execute-next-step-btn"
                >
                  {isLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Mutating Code...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      <span>Execute Next Plan Step</span>
                    </>
                  )}
                </button>
              )}

              {state.phase === "execution" &&
                state.plan.length > 0 &&
                state.plan.every((s) => s.status === "completed") && (
                  <button
                    onClick={onVerifyMigration}
                    disabled={isLoading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-98 flex items-center justify-center space-x-1.5"
                    id="trigger-verification-btn"
                  >
                    {isLoading ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    <span>Verify Code & Finish Report</span>
                  </button>
                )}

              {/* Complete Reset trigger */}
              <button
                onClick={onRestart}
                className="w-full bg-white hover:bg-gray-50 border border-gray-250 text-gray-700 font-bold py-2 rounded-xl text-xs transition-all cursor-pointer text-center block shadow-2xs"
                id="reset-flow-btn"
              >
                Reset Setup Workspace
              </button>
            </div>
          </div>

          {/* PHASE 1: ANALYSIS DETAILS */}
          {state.analysis && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs space-y-4" id="workflow-analysis-details">
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                  Phase 1 Output
                </span>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-tight mt-0.5">
                  Assessment Specs
                </h4>
              </div>

              {/* Tech differences bento tags */}
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono leading-normal" id="tech-details-bento">
                <div className="bg-rose-50 border border-rose-100 text-rose-800 p-2.5 rounded-xl">
                  <span className="font-sans font-bold block text-[9px] uppercase tracking-wider text-rose-500 mb-1">Source stack</span>
                  {state.analysis.sourceTechDetails}
                </div>
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-2.5 rounded-xl">
                  <span className="font-sans font-bold block text-[9px] uppercase tracking-wider text-emerald-500 mb-1">Target stack</span>
                  {state.analysis.targetTechDetails}
                </div>
              </div>

              {/* Breaking Changes */}
              <div className="space-y-1.5" id="major-breaking-changes">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                  Major Structural Shifts ({state.analysis.majorBreakingChanges.length})
                </span>
                <ul className="space-y-1.5" id="breaking-changes-list">
                  {state.analysis.majorBreakingChanges.map((change, i) => (
                    <li key={i} className="text-[11px] text-gray-600 flex items-start" id={`breaking-item-${i}`}>
                      <span className="text-rose-500 font-bold mr-1.5 select-none">•</span>
                      <span>{change}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* PHASE 2: PLAN EXECUTION TIMELINE */}
          {state.plan.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs space-y-4" id="workflow-plan-timeline">
              <div className="flex items-center justify-between" id="timeline-header">
                <div>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                    Phase 2 Output
                  </span>
                  <h4 className="text-xs font-bold text-gray-900 uppercase tracking-tight mt-0.5">
                    Plan Timeline
                  </h4>
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full capitalize">
                  {state.analysis?.complexityRating || "medium"} complexity
                </span>
              </div>

              {/* Plan Steps list */}
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1" id="plan-steps-list">
                {state.plan.map((step, index) => {
                  return (
                    <div
                      key={step.id}
                      className={`p-3 rounded-xl border transition-all text-xs flex flex-col space-y-2 relative ${
                        step.status === "completed"
                          ? "bg-emerald-50/20 border-emerald-100"
                          : step.status === "in_progress"
                          ? "bg-indigo-50 border-indigo-300 ring-2 ring-indigo-50"
                          : step.status === "failed"
                          ? "bg-rose-50/30 border-rose-200"
                          : "bg-gray-50/50 border-gray-200"
                      }`}
                      id={`plan-step-card-${step.id}`}
                    >
                      {/* Step index & status */}
                      <div className="flex items-center justify-between" id={`step-header-${step.id}`}>
                        <div className="flex items-center space-x-1.5 font-bold">
                          <span className="bg-white border border-gray-250 text-gray-600 rounded-md px-1.5 py-0.5 text-[9px] font-mono leading-none">
                            Step {index + 1}
                          </span>
                          <span className="text-gray-900 truncate max-w-[130px]">{step.title}</span>
                        </div>

                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                            step.status === "completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : step.status === "in_progress"
                              ? "bg-indigo-100 text-indigo-800 animate-pulse"
                              : step.status === "failed"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {step.status}
                        </span>
                      </div>

                      {/* Description snippet */}
                      <p className="text-[11px] text-gray-500 leading-normal" id={`step-desc-${step.id}`}>
                        {step.description}
                      </p>

                      {/* Affected files preview */}
                      <div className="flex items-center gap-1 flex-wrap text-[10px] font-mono text-gray-400 mt-1" id={`step-files-${step.id}`}>
                        <span>Affects:</span>
                        {step.filesAffected.map((file, fIdx) => (
                          <span key={fIdx} className="bg-white border border-gray-150 px-1 py-0.5 rounded text-gray-600 max-w-[140px] truncate" title={file}>
                            {file.split("/").pop()}
                          </span>
                        ))}
                      </div>

                      {/* INTERACTIVE ACTIONS INDIVIDUAL STEPS */}
                      {isInteractiveMode && state.phase === "execution" && (
                        <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-gray-100 mt-1" id={`step-actions-${step.id}`}>
                          {step.status === "pending" && (
                            <button
                              onClick={() => onExecuteStep(step.id)}
                              disabled={isLoading}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[10px] cursor-pointer transition-colors active:scale-95"
                              id={`step-run-btn-${step.id}`}
                            >
                              Run Step
                            </button>
                          )}
                          {step.status === "completed" && (
                            <button
                              onClick={() => onRollbackStep(step.id)}
                              disabled={isLoading}
                              className="px-2 py-1 bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-200 text-gray-600 hover:text-rose-700 rounded-lg text-[10px] cursor-pointer transition-all flex items-center space-x-1"
                              id={`step-rollback-btn-${step.id}`}
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>Rollback</span>
                            </button>
                          )}
                          {step.status === "failed" && (
                            <button
                              onClick={() => onExecuteStep(step.id)}
                              disabled={isLoading}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] cursor-pointer transition-colors"
                              id={`step-retry-btn-${step.id}`}
                            >
                              Retry Step
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: MIGRATED FILE VIEWER & CODE COMPLIANCE METRICS */}
        <div className="lg:col-span-2 space-y-6" id="workflow-right-panel">
          
          {/* VERIFICATION REPORT PANEL */}
          {state.verification && (
            <div className="bg-white border border-emerald-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4" id="workflow-verification-panel">
              <div className="flex items-start justify-between pb-3 border-b border-emerald-100" id="verification-header">
                <div>
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest block">
                    Phase 4 Output
                  </span>
                  <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5 mt-0.5">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    <span>Compliance Verification</span>
                  </h3>
                </div>

                {/* score badge */}
                <div className="text-right" id="verification-score-badge">
                  <span className="text-[10px] text-gray-400 font-bold block uppercase tracking-wider">Quality Score</span>
                  <span className="text-2xl font-bold font-mono text-emerald-600 mt-1 block">
                    {state.verification.score}/100
                  </span>
                </div>
              </div>

              {/* summary text */}
              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed font-sans bg-emerald-50/40 p-3.5 border border-emerald-100 rounded-xl" id="verification-summary">
                {state.verification.reportSummary}
              </p>

              {/* left over concerns checklist */}
              <div className="space-y-3" id="verification-issues-box">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                  Remaining Items Checklist ({state.verification.remainingIssues.length})
                </span>

                {state.verification.remainingIssues.length === 0 ? (
                  <div className="p-4 bg-emerald-50/20 border border-emerald-150 rounded-xl text-center" id="empty-issues-celebration">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-1.5" />
                    <span className="text-xs font-bold text-emerald-900">Zero Technical Debt!</span>
                    <p className="text-[10px] text-emerald-700 mt-0.5">
                      The code completely matches structural standards of the target framework.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto" id="issues-list-container">
                    {state.verification.remainingIssues.map((issue, idx) => (
                      <div key={idx} className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs space-y-1.5" id={`issue-card-${idx}`}>
                        <div className="flex items-center justify-between" id={`issue-header-${idx}`}>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-gray-900 truncate max-w-[150px]" title={issue.file}>
                              {issue.file.split("/").pop()}
                            </span>
                            <span className="bg-gray-200 text-gray-600 px-1 py-0.5 rounded text-[9px] font-mono">
                              Line {issue.line}
                            </span>
                          </div>

                          <span className="bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded-full border border-rose-100 text-[9px] font-bold uppercase tracking-wider">
                            {issue.severity}
                          </span>
                        </div>

                        <p className="text-gray-600 leading-normal" id={`issue-text-${idx}`}>{issue.issue}</p>

                        <div className="bg-white border border-gray-150 rounded p-2 text-[10px] text-indigo-900 font-mono" id={`issue-suggestion-${idx}`}>
                          <span className="font-bold block uppercase text-[8px] text-gray-400 mb-1 font-sans">Fix suggestion</span>
                          {issue.fixSuggestion}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CODEBASE OUTPUT PREVIEW TABS */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs flex flex-col space-y-4" id="workflow-migrated-files">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3" id="files-section-header">
              <div>
                <h3 className="text-sm font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                  <FileCode2 className="h-5 w-5 text-indigo-600" />
                  <span>Output Files Explorer</span>
                </h3>
                <p className="text-xs text-gray-500">Inspect migrated directories or compare against original files.</p>
              </div>

              {/* tabs row */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 max-w-full sm:max-w-md" id="tabbed-paths">
                {(state.migratedFiles.length > 0 ? state.migratedFiles : state.sourceFiles).map((file, idx) => {
                  const isSelected = idx === selectedFileIdx;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedFileIdx(idx)}
                      className={`px-3 py-1.5 border rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-600 font-bold shadow-2xs"
                          : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                      }`}
                      id={`output-file-tab-${idx}`}
                    >
                      {file.path.split("/").pop()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Render actual code block with DiffViewer */}
            {currentFile && (
              <div id="file-diff-rendered-container">
                <DiffViewer
                  originalPath={
                    state.sourceFiles.find(
                      (sf) => sf.path.split(".")[0] === currentFile.path.split(".")[0]
                    )?.path
                  }
                  originalContent={
                    state.sourceFiles.find(
                      (sf) => sf.path.split(".")[0] === currentFile.path.split(".")[0]
                    )?.content
                  }
                  migratedPath={currentFile.path}
                  migratedContent={currentFile.content}
                />
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
