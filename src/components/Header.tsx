import { HelpCircle, RefreshCw, Layers, Sparkles } from "lucide-react";

interface HeaderProps {
  backendOnline: boolean | null;
  onNewSession: () => void;
  sessionsCount: number;
}

export default function Header({ backendOnline, onNewSession, sessionsCount }: HeaderProps) {
  return (
    <header className="border-b border-gray-200 bg-white sticky top-0 z-50 shadow-2xs" id="app-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand/logo block */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={onNewSession} id="header-brand-box">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs" id="brand-logo-badge">
            <Layers className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-sans font-bold text-base sm:text-lg tracking-tight text-gray-900 leading-none">
              Migration Agent
            </span>
            <span className="text-[10px] font-mono text-indigo-600 tracking-widest uppercase mt-1 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-indigo-500 animate-pulse" />
              Planning Pattern Core
            </span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center space-x-3" id="header-toolbar-actions">
          {/* Health check badge */}
          <div
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              backendOnline === true
                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                : backendOnline === false
                ? "bg-rose-50 text-rose-700 border border-rose-100"
                : "bg-amber-50 text-amber-700 border border-amber-100"
            }`}
            id="backend-health-badge"
          >
            <div className={`w-2 h-2 rounded-full ${backendOnline === true ? "bg-emerald-500 animate-pulse" : backendOnline === false ? "bg-rose-500" : "bg-amber-500"} mr-0.5`}></div>
            <span className="font-sans hidden sm:inline">
              {backendOnline === true
                ? "LLM Migrate Engine Connected"
                : backendOnline === false
                ? "Engine Offline"
                : "Awaiting LLM Connection..."}
            </span>
            <span className="font-sans sm:hidden">
              {backendOnline === true ? "Online" : "Offline"}
            </span>
          </div>

          <button
            onClick={onNewSession}
            className="flex items-center space-x-1 px-3 py-1.5 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-xs font-medium transition-colors shadow-2xs cursor-pointer active:scale-95"
            id="new-workspace-btn"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reset Setup</span>
          </button>
        </div>
      </div>
    </header>
  );
}
