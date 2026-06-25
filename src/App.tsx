import { useState, useEffect } from "react";
import Header from "./components/Header";
import SidebarHistory from "./components/SidebarHistory";
import CodeWorkspace from "./components/CodeWorkspace";
import MigrationWorkflowView from "./components/MigrationWorkflowView";
import { MigrationSession, MigrationFile, MigrationState, MigrationStep } from "./types";
import { AlertTriangle, ChevronLeft, ChevronRight, Sparkles, Wand2 } from "lucide-react";

const INITIAL_FILES: MigrationFile[] = [
  {
    path: "src/components/UserProfile.jsx",
    content: `import React, { Component } from 'react';
import { fetchUserData } from '../utils/api';

class UserProfile extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      isLoading: true
    };
  }

  componentDidMount() {
    fetchUserData(this.props.userId).then(data => {
      this.setState({ user: data, isLoading: false });
    });
  }

  render() {
    const { user, isLoading } = this.state;
    if (isLoading) return <div>Loading...</div>;
    return <div><h2>{user.name}</h2></div>;
  }
}

export default UserProfile;`
  }
];

export default function App() {
  // Session rails history
  const [sessions, setSessions] = useState<MigrationSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Connection and Workspace Configs
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [sourceFiles, setSourceFiles] = useState<MigrationFile[]>(INITIAL_FILES);
  const [sourceFramework, setSourceFramework] = useState("React (Class Components)");
  const [targetFramework, setTargetFramework] = useState("React (Hooks)");

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [isInteractiveMode, setIsInteractiveMode] = useState(true);

  // Active state parameters
  const [activeState, setActiveState] = useState<MigrationState | null>(null);

  // Perform quick health check to verify backend server
  useEffect(() => {
    async function checkHealth() {
      try {
        const response = await fetch("/api/health");
        const data = await response.json();
        if (data && data.status === "ok") {
          setBackendOnline(true);
        } else {
          setBackendOnline(false);
        }
      } catch (err) {
        console.error("Health check failed:", err);
        setBackendOnline(false);
      }
    }
    checkHealth();
  }, []);

  // Retrieve stored sessions from localStorage on boot
  useEffect(() => {
    try {
      const stored = localStorage.getItem("migration_agent_sessions_v1");
      if (stored) {
        const parsed = JSON.parse(stored);
        setSessions(parsed);
        if (parsed.length > 0) {
          // Select latest session by default
          setCurrentSessionId(parsed[0].id);
          setActiveState(parsed[0].state);
          setSourceFramework(parsed[0].sourceFramework);
          setTargetFramework(parsed[0].targetFramework);
        }
      }
    } catch (err) {
      console.error("Failed to load sessions from localStorage:", err);
    }
  }, []);

  // Sync state changes to sessions array and localStorage
  const syncSessionToStorage = (updatedSessions: MigrationSession[]) => {
    setSessions(updatedSessions);
    try {
      localStorage.setItem("migration_agent_sessions_v1", JSON.stringify(updatedSessions));
    } catch (err) {
      console.error("Failed to sync sessions to localStorage:", err);
    }
  };

  const updateActiveSessionState = (newState: MigrationState) => {
    setActiveState(newState);
    if (currentSessionId) {
      const updated = sessions.map((s) => {
        if (s.id === currentSessionId) {
          return { ...s, state: newState, timestamp: new Date().toISOString() };
        }
        return s;
      });
      syncSessionToStorage(updated);
    }
  };

  // Switch between sessions
  const handleSelectSession = (id: string) => {
    const session = sessions.find((s) => s.id === id);
    if (session) {
      setCurrentSessionId(id);
      setActiveState(session.state);
      setSourceFramework(session.sourceFramework);
      setTargetFramework(session.targetFramework);
      setSourceFiles(session.state.sourceFiles);
      setError(null);
    }
  };

  // Delete session
  const handleDeleteSession = (id: string) => {
    const updated = sessions.filter((s) => s.id !== id);
    syncSessionToStorage(updated);
    if (currentSessionId === id) {
      if (updated.length > 0) {
        handleSelectSession(updated[0].id);
      } else {
        setCurrentSessionId(null);
        setActiveState(null);
        setSourceFiles(INITIAL_FILES);
      }
    }
  };

  // Clear all sessions
  const handleClearAllSessions = () => {
    if (window.confirm("Flush all migration tracks from cache? This action cannot be reverted.")) {
      syncSessionToStorage([]);
      setCurrentSessionId(null);
      setActiveState(null);
      setSourceFiles(INITIAL_FILES);
    }
  };

  // Reset workspace
  const handleNewSession = () => {
    setCurrentSessionId(null);
    setActiveState(null);
    setSourceFiles([
      {
        path: "src/components/UserProfile.jsx",
        content: `import React, { Component } from 'react';
import { fetchUserData } from '../utils/api';

class UserProfile extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      isLoading: true
    };
  }

  componentDidMount() {
    fetchUserData(this.props.userId).then(data => {
      this.setState({ user: data, isLoading: false });
    });
  }

  render() {
    const { user, isLoading } = this.state;
    if (isLoading) return <div>Loading...</div>;
    return <div><h2>{user.name}</h2></div>;
  }
}

export default UserProfile;`
      }
    ]);
    setError(null);
  };

  // START INTERACTIVE MIGRATION (Analysis -> Planning)
  const handleStartInteractive = async () => {
    setIsLoading(true);
    setError(null);
    setIsInteractiveMode(true);
    setLoadingStep("Phase 1: Analysing source codebase files structure...");

    try {
      // 1. Run Analysis
      const analysisRes = await fetch("/api/migrate/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceFiles,
          sourceFramework,
          targetFramework,
        }),
      });

      const analysisData = await analysisRes.json();
      if (!analysisRes.ok || !analysisData.success) {
        throw new Error(analysisData.error || "Workspace analysis failed.");
      }

      const analysis = analysisData.analysis;

      // 2. Generate Plan
      setLoadingStep("Phase 2: Formulating step-by-step dependency plan tree...");
      const planRes = await fetch("/api/migrate/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceFiles,
          sourceFramework,
          targetFramework,
          analysisSummary: analysis.summary,
        }),
      });

      const planData = await planRes.json();
      if (!planRes.ok || !planData.success) {
        throw new Error(planData.error || "Plan timeline generation failed.");
      }

      const plan: MigrationStep[] = (planData.steps || []).map((s: any) => ({
        ...s,
        status: "pending",
      }));

      // Initialize session state
      const stateObj: MigrationState = {
        phase: "planning",
        sourceFiles,
        migratedFiles: sourceFiles.map((sf) => ({ ...sf, originalContent: sf.content })),
        plan,
        analysis,
        verification: null,
        activeStepId: null,
      };

      const newSession: MigrationSession = {
        id: crypto.randomUUID(),
        name: `Migration: ${sourceFramework.split(" ")[0]} to ${targetFramework.split(" ")[0]}`,
        sourceFramework,
        targetFramework,
        timestamp: new Date().toISOString(),
        state: stateObj,
      };

      const updatedSessions = [newSession, ...sessions];
      syncSessionToStorage(updatedSessions);
      setCurrentSessionId(newSession.id);
      setActiveState(stateObj);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Network error while starting migration.");
    } finally {
      setIsLoading(false);
    }
  };

  // START ONE SHOT FULL AUTOMATION
  const handleStartOneShot = async () => {
    setIsLoading(true);
    setError(null);
    setIsInteractiveMode(false);
    setLoadingStep("Analyzing, planning, mutating, and validating your codebase...");

    try {
      const response = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceFiles,
          sourceFramework,
          targetFramework,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "The automated migration agent pipeline failed.");
      }

      const stateObj: MigrationState = {
        phase: "completed",
        sourceFiles,
        migratedFiles: data.migratedFiles,
        plan: data.plan,
        analysis: data.analysis,
        verification: data.verification,
        activeStepId: null,
      };

      const newSession: MigrationSession = {
        id: crypto.randomUUID(),
        name: `Auto: ${sourceFramework.split(" ")[0]} to ${targetFramework.split(" ")[0]}`,
        sourceFramework,
        targetFramework,
        timestamp: new Date().toISOString(),
        state: stateObj,
      };

      const updatedSessions = [newSession, ...sessions];
      syncSessionToStorage(updatedSessions);
      setCurrentSessionId(newSession.id);
      setActiveState(stateObj);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed during automated one-shot pipeline.");
    } finally {
      setIsLoading(false);
    }
  };

  // LOCK AND APPROVE THE PLAN
  const handleApprovePlan = () => {
    if (!activeState) return;
    updateActiveSessionState({
      ...activeState,
      phase: "execution",
    });
  };

  // EXECUTE SPECIFIC PLAN STEP (Interactive)
  const handleExecuteStep = async (stepId: string) => {
    if (!activeState) return;
    setIsLoading(true);
    setError(null);
    setLoadingStep(`Mutating codebase files for step: ${stepId}...`);

    try {
      const targetStep = activeState.plan.find((s) => s.id === stepId);
      if (!targetStep) throw new Error("Specified step not found in active plan.");

      // Set step to in_progress
      const progressPlan = activeState.plan.map((s) =>
        s.id === stepId ? { ...s, status: "in_progress" as const } : s
      );
      updateActiveSessionState({
        ...activeState,
        plan: progressPlan,
      });

      const completedStepsSummary = activeState.plan
        .filter((s) => s.status === "completed")
        .map((s) => `${s.title}: ${s.description}`)
        .join("\n");

      const response = await fetch("/api/migrate/execute-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceFiles: activeState.sourceFiles,
          currentFiles: activeState.migratedFiles,
          sourceFramework,
          targetFramework,
          step: {
            id: targetStep.id,
            title: targetStep.title,
            description: targetStep.description,
            complexity: targetStep.complexity,
            filesAffected: targetStep.filesAffected,
          },
          previousStepsSummary: completedStepsSummary,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        // Mark step as failed
        const failedPlan = activeState.plan.map((s) =>
          s.id === stepId ? { ...s, status: "failed" as const } : s
        );
        updateActiveSessionState({ ...activeState, plan: failedPlan });
        throw new Error(data.error || "Mutation step failed.");
      }

      // Merge mutated files back into the migrated files catalog
      const updatedMigFiles = [...activeState.migratedFiles];
      const mutatedFiles: { path: string; content: string }[] = data.mutatedFiles || [];

      mutatedFiles.forEach((mFile) => {
        // Look for exact match or extension match
        const matchIdx = updatedMigFiles.findIndex(
          (u) =>
            u.path === mFile.path ||
            u.path.split(".")[0] === mFile.path.split(".")[0]
        );

        if (matchIdx !== -1) {
          // Keep original content reference from sourceFiles
          const origMatch = activeState.sourceFiles.find(
            (o) => o.path.split(".")[0] === mFile.path.split(".")[0]
          );
          updatedMigFiles[matchIdx] = {
            path: mFile.path,
            content: mFile.content,
            originalContent: origMatch ? origMatch.content : updatedMigFiles[matchIdx].originalContent,
          };
        } else {
          updatedMigFiles.push({
            path: mFile.path,
            content: mFile.content,
          });
        }
      });

      const completedPlan = progressPlan.map((s) =>
        s.id === stepId ? { ...s, status: "completed" as const } : s
      );

      updateActiveSessionState({
        ...activeState,
        plan: completedPlan,
        migratedFiles: updatedMigFiles,
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to execute individual step.");
    } finally {
      setIsLoading(false);
    }
  };

  // ROLL BACK SPECIFIC STEP (Extension Challenge)
  const handleRollbackStep = (stepId: string) => {
    if (!activeState) return;
    const targetStep = activeState.plan.find((s) => s.id === stepId);
    if (!targetStep) return;

    if (window.confirm(`Are you sure you want to rollback step "${targetStep.title}"? This reverts its affected files.`)) {
      const revertedMigFiles = [...activeState.migratedFiles];

      targetStep.filesAffected.forEach((filePath) => {
        const origFile = activeState.sourceFiles.find(
          (o) =>
            o.path === filePath ||
            o.path.split(".")[0] === filePath.split(".")[0]
        );

        const matchIdx = revertedMigFiles.findIndex(
          (m) =>
            m.path === filePath ||
            m.path.split(".")[0] === filePath.split(".")[0]
        );

        if (matchIdx !== -1) {
          if (origFile) {
            revertedMigFiles[matchIdx] = {
              path: origFile.path,
              content: origFile.content,
              originalContent: origFile.content,
            };
          } else {
            // If it was newly created, we remove it
            revertedMigFiles.splice(matchIdx, 1);
          }
        }
      });

      const updatedPlan = activeState.plan.map((s) =>
        s.id === stepId ? { ...s, status: "pending" as const } : s
      );

      updateActiveSessionState({
        ...activeState,
        plan: updatedPlan,
        migratedFiles: revertedMigFiles,
      });
    }
  };

  // RUN SEQUENTIAL NEXT STEP
  const handleExecuteNextStep = () => {
    if (!activeState) return;
    const nextStep = activeState.plan.find((s) => s.status === "pending" || s.status === "failed");
    if (nextStep) {
      handleExecuteStep(nextStep.id);
    }
  };

  // VERIFY MIGRATION (Interactive final stage)
  const handleVerifyMigration = async () => {
    if (!activeState) return;
    setIsLoading(true);
    setError(null);
    setLoadingStep("Phase 4: Running final structural QA review check...");

    try {
      const response = await fetch("/api/migrate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceFiles: activeState.sourceFiles,
          migratedFiles: activeState.migratedFiles,
          sourceFramework,
          targetFramework,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Validation score generation failed.");
      }

      updateActiveSessionState({
        ...activeState,
        phase: "completed",
        verification: data.verification,
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to run verification scanner.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-850 select-none" id="app-workspace">
      {/* Premium Header */}
      <Header backendOnline={backendOnline} onNewSession={handleNewSession} sessionsCount={sessions.length} />

      {/* Workspace split view */}
      <div className="flex-1 flex overflow-hidden relative" id="app-split-container">
        {/* Session history tracks rail (Collapsible) */}
        {showSidebar && (
          <div className="w-80 shrink-0 hidden md:block" id="sidebar-panel">
            <SidebarHistory
              sessions={sessions}
              currentSessionId={currentSessionId}
              onSelectSession={handleSelectSession}
              onDeleteSession={handleDeleteSession}
              onClearAll={handleClearAllSessions}
            />
          </div>
        )}

        {/* Dashboard Panels */}
        <div className="flex-1 overflow-y-auto" id="dashboard-scroller">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6" id="dashboard-padding-wrapper">
            
            {/* Collapse Sidebar toolbar */}
            <div className="hidden md:flex justify-between items-center bg-white px-4 py-3 rounded-2xl border border-gray-200 shadow-3xs" id="sidebar-action-toggle">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="flex items-center space-x-1.5 text-xs text-gray-500 hover:text-indigo-600 transition-colors font-semibold cursor-pointer"
                id="toggle-sidebar-button"
              >
                {showSidebar ? (
                  <>
                    <ChevronLeft className="h-4 w-4" />
                    <span>Collapse Rails History</span>
                  </>
                ) : (
                  <>
                    <ChevronRight className="h-4 w-4" />
                    <span>Expand Rails History</span>
                  </>
                )}
              </button>
              <div className="text-[10px] text-gray-400 font-mono tracking-wider">
                COGNITIVE PILOT CORE V1.2
              </div>
            </div>

            {/* Error notifications */}
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 flex items-start space-x-3 shadow-2xs" id="app-error-alert">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5 animate-bounce" />
                <div className="flex-1">
                  <h4 className="font-bold text-sm text-rose-900">Agent Pipeline Exception</h4>
                  <p className="text-xs text-rose-700/90 mt-1">{error}</p>
                </div>
              </div>
            )}

            {/* If Backend Offline Warning */}
            {backendOnline === false && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 flex items-start space-x-3 shadow-2xs animate-pulse" id="app-offline-alert">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-bold text-sm text-amber-900">Awaiting Gemini Engine Service</h4>
                  <p className="text-xs text-amber-700/90 mt-1">
                    The background migration node server is booting up or connecting. Please double check that your `GEMINI_API_KEY` is safely configured in your settings.
                  </p>
                </div>
              </div>
            )}

            {/* MAIN CONTENT PANELS SWITCH */}
            {isLoading ? (
              /* Premium Spinner loader with step logging feedback */
              <div className="bg-white rounded-2xl border border-gray-200 p-8 sm:p-12 shadow-xs text-center flex flex-col items-center justify-center min-h-[350px]" id="agent-active-loader">
                <div className="relative mb-6" id="loader-circles">
                  <div className="w-16 h-16 rounded-full border-4 border-gray-150 border-t-indigo-600 animate-spin"></div>
                  <div className="absolute inset-2 w-12 h-12 rounded-full border-4 border-dashed border-indigo-300 animate-pulse"></div>
                  <Wand2 className="h-5 w-5 text-indigo-600 absolute inset-0 m-auto animate-pulse" />
                </div>

                <h3 className="font-bold text-gray-900 text-base tracking-tight">
                  Running Cognitive LLM Operations
                </h3>
                <p className="text-xs sm:text-sm text-indigo-600 font-mono font-bold mt-2 animate-pulse bg-indigo-50 border border-indigo-100 px-3.5 py-1.5 rounded-full inline-block">
                  {loadingStep}
                </p>
                <p className="text-xs text-gray-400 mt-4 max-w-md mx-auto leading-relaxed">
                  The agent is conducting deep source inspection, dependency matching, incremental component refactoring, and verifying type consistency against compiler expectations. This may take up to 10 seconds.
                </p>
              </div>
            ) : activeState ? (
              /* Interactive view dashboard */
              <MigrationWorkflowView
                state={activeState}
                sourceFramework={sourceFramework}
                targetFramework={targetFramework}
                onApprovePlan={handleApprovePlan}
                onExecuteNextStep={handleExecuteNextStep}
                onExecuteStep={handleExecuteStep}
                onRollbackStep={handleRollbackStep}
                onVerifyMigration={handleVerifyMigration}
                onRestart={handleNewSession}
                isLoading={isLoading}
                isInteractiveMode={isInteractiveMode}
              />
            ) : (
              /* Config workspace panel */
              <CodeWorkspace
                sourceFiles={sourceFiles}
                setSourceFiles={setSourceFiles}
                sourceFramework={sourceFramework}
                setSourceFramework={setSourceFramework}
                targetFramework={targetFramework}
                setTargetFramework={setTargetFramework}
                onStartInteractive={handleStartInteractive}
                onStartOneShot={handleStartOneShot}
                isLoading={isLoading}
              />
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
