import { History, Trash2, ChevronRight, Layers, FileCode2, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { MigrationSession } from "../types";

interface SidebarHistoryProps {
  sessions: MigrationSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onClearAll: () => void;
}

export default function SidebarHistory({
  sessions,
  currentSessionId,
  onSelectSession,
  onDeleteSession,
  onClearAll,
}: SidebarHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = sessions.filter((s) => {
    const term = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(term) ||
      s.sourceFramework.toLowerCase().includes(term) ||
      s.targetFramework.toLowerCase().includes(term)
    );
  });

  return (
    <div className="flex flex-col h-full bg-gray-50 border-r border-gray-200" id="sidebar-container">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-gray-200" id="sidebar-header">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-gray-700 font-bold text-xs uppercase tracking-wider">
            <History className="h-4 w-4 text-gray-500" />
            <span>Migration Rails</span>
            <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
              {sessions.length}
            </span>
          </div>
          {sessions.length > 0 && (
            <button
              onClick={onClearAll}
              className="text-[10px] text-rose-600 hover:text-rose-800 font-bold transition-colors cursor-pointer uppercase tracking-wider"
              id="clear-all-sessions-btn"
            >
              Flush Cache
            </button>
          )}
        </div>

        {/* Local session search */}
        <div className="mt-3" id="sidebar-search-box">
          <input
            type="text"
            placeholder="Search sessions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 bg-white text-gray-800 border border-gray-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-hidden transition-all shadow-2xs"
            id="sidebar-search-input"
          />
        </div>
      </div>

      {/* Sessions list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2" id="sidebar-sessions-list">
        {filtered.length === 0 ? (
          <div className="text-center py-10 px-4" id="empty-sidebar-indicator">
            <Layers className="h-8 w-8 text-gray-300 mx-auto mb-2 stroke-1" />
            <p className="text-xs text-gray-400">
              {searchQuery ? "No matching tracks found" : "No active migrations stored"}
            </p>
          </div>
        ) : (
          filtered.map((session) => {
            const isSelected = session.id === currentSessionId;
            const date = new Date(session.timestamp);
            const formattedDate = date.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            const completedSteps = session.state.plan.filter((s) => s.status === "completed").length;
            const totalSteps = session.state.plan.length;

            return (
              <div
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`group relative flex items-start justify-between p-3 rounded-xl cursor-pointer transition-all border ${
                  isSelected
                    ? "bg-white border-indigo-600 shadow-xs"
                    : "bg-transparent hover:bg-white border-transparent hover:border-gray-200"
                }`}
                id={`session-item-${session.id}`}
              >
                <div className="flex-1 min-w-0 pr-4">
                  {/* Title */}
                  <h4 className="text-xs font-bold text-gray-900 truncate" title={session.name}>
                    {session.name}
                  </h4>

                  {/* Framework pair badge */}
                  <div className="flex items-center space-x-1 mt-1 font-mono text-[9px] text-gray-500">
                    <span className="truncate">{session.sourceFramework}</span>
                    <span>→</span>
                    <span className="truncate text-indigo-600 font-semibold">{session.targetFramework}</span>
                  </div>

                  {/* Status indicators */}
                  <div className="flex items-center space-x-2 mt-2">
                    {/* Phase Badge */}
                    <span
                      className={`text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                        session.state.phase === "completed"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : session.state.phase === "idle"
                          ? "bg-gray-100 text-gray-600"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-100 animate-pulse"
                      }`}
                    >
                      {session.state.phase}
                    </span>

                    {/* Progress fraction if plan is set */}
                    {totalSteps > 0 && (
                      <span className="text-[10px] text-gray-400 font-mono">
                        {completedSteps}/{totalSteps} steps
                      </span>
                    )}
                  </div>

                  <span className="text-[9px] text-gray-400 block mt-1.5">{formattedDate}</span>
                </div>

                {/* Trash button */}
                <div className="flex items-center space-x-1 self-center shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-all cursor-pointer"
                    title="Delete session track"
                    id={`delete-session-btn-${session.id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <ChevronRight
                    className={`h-4 w-4 ${
                      isSelected ? "text-indigo-600" : "text-gray-300 group-hover:text-gray-400"
                    } transition-colors`}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 flex flex-col space-y-2 text-[10px] text-gray-500" id="sidebar-footer">
        <div className="flex items-center space-x-1.5">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
          <span className="font-semibold">Planning-driven Agent</span>
        </div>
        <p className="leading-normal">
          The agent evaluates files, forms a multi-step dependency tree, mutates the files incrementally, and reviews against target constraints.
        </p>
      </div>
    </div>
  );
}
