export interface MigrationFile {
  path: string;
  content: string;
  originalContent?: string;
}

export interface MigrationStep {
  id: string;
  title: string;
  description: string;
  status: "pending" | "in_progress" | "completed" | "failed";
  complexity: "low" | "medium" | "high";
  dependencies: string[]; // IDs of dependent steps
  filesAffected: string[]; // Paths of files affected
}

export interface MigrationAnalysis {
  summary: string;
  sourceTechDetails: string;
  targetTechDetails: string;
  complexityRating: "low" | "medium" | "high";
  majorBreakingChanges: string[];
  estimatedStepsCount: number;
}

export interface VerificationIssue {
  file: string;
  line: number;
  issue: string;
  severity: "low" | "medium" | "high";
  fixSuggestion: string;
}

export interface MigrationVerification {
  compiled: boolean;
  score: number; // 0 to 100 representing quality of migration
  remainingIssues: VerificationIssue[];
  reportSummary: string;
}

export interface MigrationState {
  phase: "idle" | "analysis" | "planning" | "execution" | "verification" | "completed";
  sourceFiles: MigrationFile[];
  migratedFiles: MigrationFile[];
  plan: MigrationStep[];
  analysis: MigrationAnalysis | null;
  verification: MigrationVerification | null;
  activeStepId: string | null;
}

export interface MigrationSession {
  id: string;
  name: string;
  sourceFramework: string;
  targetFramework: string;
  timestamp: string;
  state: MigrationState;
}
