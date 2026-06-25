import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
app.use(express.json({ limit: "15mb" })); // Allow larger codebase submissions

const PORT = 3000;

// Initialize Gemini client lazily
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY environment variable is not defined. Please configure it in your Secrets settings."
      );
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Zod validation schemas
const FileSchema = z.object({
  path: z.string().min(1, "File path is required"),
  content: z.string(),
});

const AnalyzeInputSchema = z.object({
  sourceFiles: z.array(FileSchema).min(1, "At least one file must be provided"),
  sourceFramework: z.string().min(1, "Source framework is required"),
  targetFramework: z.string().min(1, "Target framework is required"),
});

const PlanInputSchema = z.object({
  sourceFiles: z.array(FileSchema),
  sourceFramework: z.string(),
  targetFramework: z.string(),
  analysisSummary: z.string(),
});

const ExecuteStepInputSchema = z.object({
  sourceFiles: z.array(FileSchema),
  currentFiles: z.array(FileSchema),
  sourceFramework: z.string(),
  targetFramework: z.string(),
  step: z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    complexity: z.enum(["low", "medium", "high"]),
    filesAffected: z.array(z.string()),
  }),
  previousStepsSummary: z.string().optional(),
});

const VerifyInputSchema = z.object({
  sourceFiles: z.array(FileSchema),
  migratedFiles: z.array(FileSchema),
  sourceFramework: z.string(),
  targetFramework: z.string(),
  planSummary: z.string().optional(),
});

// Full combined migration request schema (one-shot POST /migrate)
const FullMigrateInputSchema = z.object({
  sourceFiles: z.array(FileSchema).min(1, "At least one file must be provided"),
  sourceFramework: z.string().min(1, "Source framework is required"),
  targetFramework: z.string().min(1, "Target framework is required"),
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 1. PHASE 1: ANALYSIS ENDPOINT
app.post("/api/migrate/analyze", async (req, res) => {
  try {
    const validated = AnalyzeInputSchema.safeParse(req.body);
    if (!validated.success) {
      res.status(400).json({ success: false, error: "Validation error", details: validated.error.flatten() });
      return;
    }

    const { sourceFiles, sourceFramework, targetFramework } = validated.data;
    const ai = getGeminiClient();

    const fileListFormatted = sourceFiles
      .map((f) => `--- FILE: ${f.path} ---\n${f.content}\n--- END FILE ---`)
      .join("\n\n");

    const systemInstruction = `You are an elite software architect specialized in code migration and refactoring.
Analyze the provided codebase which uses "${sourceFramework}" and needs to be migrated to "${targetFramework}".
Inspect the overall code files, identify critical architectural structures, external libraries used, imports/modules syntax, and breaking changes or complexities that will be encountered.

Return a high-quality structured JSON object according to the schema.`;

    const prompt = `Codebase to analyze:\n\n${fileListFormatted}\n\nPerform a complete migration assessment from ${sourceFramework} to ${targetFramework}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "A comprehensive 3-4 sentence overview of the codebase architecture, its size, status, and what the migration entails."
            },
            sourceTechDetails: {
              type: Type.STRING,
              description: "Key technology detail keywords/summary of the source code (e.g. state management, lifecycles, imports syntax, routing)."
            },
            targetTechDetails: {
              type: Type.STRING,
              description: "Key target environment expectations (e.g. hook paradigms, ESModules, TypeScript types, async/await handlers)."
            },
            complexityRating: {
              type: Type.STRING,
              description: "Estimated difficulty level: 'low', 'medium', or 'high'."
            },
            majorBreakingChanges: {
              type: Type.ARRAY,
              description: "A bulleted array listing the primary breaking syntax changes, conceptual shifts, or technical hurdles.",
              items: { type: Type.STRING }
            },
            estimatedStepsCount: {
              type: Type.INTEGER,
              description: "Estimated number of migration plan steps needed."
            }
          },
          required: ["summary", "sourceTechDetails", "targetTechDetails", "complexityRating", "majorBreakingChanges", "estimatedStepsCount"]
        }
      }
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    res.json({ success: true, analysis: parsed });
  } catch (error: any) {
    console.error("Analysis Error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to analyze codebase" });
  }
});

// 2. PHASE 2: PLANNING ENDPOINT
app.post("/api/migrate/plan", async (req, res) => {
  try {
    const validated = PlanInputSchema.safeParse(req.body);
    if (!validated.success) {
      res.status(400).json({ success: false, error: "Validation error", details: validated.error.flatten() });
      return;
    }

    const { sourceFiles, sourceFramework, targetFramework, analysisSummary } = validated.data;
    const ai = getGeminiClient();

    const fileListFormatted = sourceFiles
      .map((f) => `File Path: ${f.path}\nContent Preview (first 50 lines):\n${f.content.split("\n").slice(0, 50).join("\n")}`)
      .join("\n\n");

    const systemInstruction = `You are a software execution planner. Given a codebase and an analysis summary of migrating from "${sourceFramework}" to "${targetFramework}", define a logical, ordered, and modular step-by-step migration plan.
Each step should target concrete changes. Ensure there are dependencies where later steps require earlier files/modules to be migrated first.
For example, migrate dependencies/utilities first, then core models, then main entry points.
Always return structured JSON matches the responseSchema. Make sure to generate unique logical string IDs for steps (e.g. 'step-1-utils', 'step-2-models', etc.).`;

    const prompt = `Create a step-by-step migration plan.
Codebase File Paths:
${fileListFormatted}

Assessment Summary:
${analysisSummary}

Output a comprehensive JSON migration plan with list of steps.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              description: "The sequence of migration steps to perform.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "A simple alphanumeric id, e.g. 'step-1-utils'" },
                  title: { type: Type.STRING, description: "Short title of this migration task." },
                  description: { type: Type.STRING, description: "Detailed guide of what to refactor, rename, or structure in this step." },
                  complexity: { type: Type.STRING, description: "Complexity: 'low', 'medium', or 'high'." },
                  dependencies: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Array of step IDs that must be completed prior to this." },
                  filesAffected: { type: Type.ARRAY, items: { type: Type.STRING }, description: "File paths in the codebase that are modified or created in this step." }
                },
                required: ["id", "title", "description", "complexity", "dependencies", "filesAffected"]
              }
            }
          },
          required: ["steps"]
        }
      }
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    res.json({ success: true, steps: parsed.steps || [] });
  } catch (error: any) {
    console.error("Planning Error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to generate migration plan" });
  }
});

// 3. PHASE 3: EXECUTE STEP ENDPOINT
app.post("/api/migrate/execute-step", async (req, res) => {
  try {
    const validated = ExecuteStepInputSchema.safeParse(req.body);
    if (!validated.success) {
      res.status(400).json({ success: false, error: "Validation error", details: validated.error.flatten() });
      return;
    }

    const { sourceFiles, currentFiles, sourceFramework, targetFramework, step, previousStepsSummary } = validated.data;
    const ai = getGeminiClient();

    const formattedOriginalFiles = sourceFiles
      .map((f) => `--- ORIGINAL FILE: ${f.path} ---\n${f.content}\n--- END ORIGINAL ---`)
      .join("\n\n");

    const formattedCurrentFiles = currentFiles
      .map((f) => `--- CURRENT MODIFIED FILE: ${f.path} ---\n${f.content}\n--- END CURRENT ---`)
      .join("\n\n");

    const systemInstruction = `You are an elite compiler and code migration engine.
Your task is to execute a SINGLE concrete migration step to convert code from "${sourceFramework}" to "${targetFramework}".
You are provided the Original files and the Current (potentially partially migrated) files.
You must apply the changes requested in the step:
TITLE: ${step.title}
GUIDELINE: ${step.description}
AFFECTED FILES: ${step.filesAffected.join(", ")}

For files in the 'filesAffected' list:
- Convert their syntax, libraries, structures, or types perfectly from the source framework to the target framework.
- If a file has a extension change (e.g. JS -> TS, or JSX -> TSX), you can output the modified path (e.g., 'src/components/UserProfile.tsx' instead of '.jsx').
- Output the COMPLETELY migrated, high-quality, fully populated code files. Never use placeholders or truncate code (e.g. do NOT write "// rest of code goes here...").
- Preserve all useful core business logic, variables, and properties from the original files.
- Return a JSON list of files mutated or created. Do not include files that did not change in this specific step.`;

    const prompt = `Execute migration step: "${step.title}".
Original Source Codebase:
${formattedOriginalFiles}

Current (Partially Migrated) Codebase:
${formattedCurrentFiles}

Previous Steps Completed Summary:
${previousStepsSummary || "None. This is the first step."}

Perform the specified step and return the mutated/created files in JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mutatedFiles: {
              type: Type.ARRAY,
              description: "Files mutated or newly created during this step.",
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING, description: "File path. Note that you may adjust extension (e.g. .js to .ts or .jsx to .tsx) as appropriate." },
                  content: { type: Type.STRING, description: "Full fully-migrated content of the file. DO NOT TRUNCATE OR INCLUDE PLACEHOLDERS." }
                },
                required: ["path", "content"]
              }
            },
            explanation: {
              type: Type.STRING,
              description: "A summary detailing what changes were introduced to the code in this step, why they are compliant, and warnings if any."
            }
          },
          required: ["mutatedFiles", "explanation"]
        }
      }
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    res.json({ success: true, ...parsed });
  } catch (error: any) {
    console.error("Execute Step Error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to execute migration step" });
  }
});

// 4. PHASE 4: VERIFICATION ENDPOINT
app.post("/api/migrate/verify", async (req, res) => {
  try {
    const validated = VerifyInputSchema.safeParse(req.body);
    if (!validated.success) {
      res.status(400).json({ success: false, error: "Validation error", details: validated.error.flatten() });
      return;
    }

    const { sourceFiles, migratedFiles, sourceFramework, targetFramework, planSummary } = validated.data;
    const ai = getGeminiClient();

    const originalFormatted = sourceFiles
      .map((f) => `Original Path: ${f.path}`)
      .join("\n");

    const migratedFormatted = migratedFiles
      .map((f) => `--- MIGRATED FILE: ${f.path} ---\n${f.content}\n--- END MIGRATED ---`)
      .join("\n\n");

    const systemInstruction = `You are a strict, objective QA quality-gates system and code compiler auditor.
Analyze the final migrated files to verify if the migration from "${sourceFramework}" to "${targetFramework}" succeeded.
- Scan for remaining legacy syntax components (e.g., leftover 'this.state' or 'Component' from react, or 'require()' in ESModules, or synchronous route signatures in FastAPI).
- Verify basic syntax sanity and potential compilation bottlenecks.
- Estimate a migration success quality score from 0 (failed/garbage) to 100 (flawless, fully production ready).
- List any minor remaining issues or cleanup instructions.
Return a structured JSON object according to responseSchema.`;

    const prompt = `Original files list:
${originalFormatted}

Migrated codebase for verification:
${migratedFormatted}

Verify this migrated code and generate a Quality/Compliance report.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            compiled: {
              type: Type.BOOLEAN,
              description: "Whether the code is syntactically coherent and free of obvious fatal compilation bugs."
            },
            score: {
              type: Type.INTEGER,
              description: "Quality score from 0 to 100 representing compliance with target framework design standards."
            },
            remainingIssues: {
              type: Type.ARRAY,
              description: "Leftover issues, small syntax bugs, or potential cleanups.",
              items: {
                type: Type.OBJECT,
                properties: {
                  file: { type: Type.STRING, description: "File path containing the issue." },
                  line: { type: Type.INTEGER, description: "Line number of the issue (or 0 for global)." },
                  issue: { type: Type.STRING, description: "What issue was found." },
                  severity: { type: Type.STRING, description: "Severity: 'low', 'medium', or 'high'." },
                  fixSuggestion: { type: Type.STRING, description: "Quick code fix instructions." }
                },
                required: ["file", "line", "issue", "severity", "fixSuggestion"]
              }
            },
            reportSummary: {
              type: Type.STRING,
              description: "A summary of the verification report. Commend the good conversions and identify critical spots."
            }
          },
          required: ["compiled", "score", "remainingIssues", "reportSummary"]
        }
      }
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    res.json({ success: true, verification: parsed });
  } catch (error: any) {
    console.error("Verification Error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to verify migrated codebase" });
  }
});

// 5. ONE-SHOT COMBINED POST /migrate ENDPOINT (Required Core Feature)
app.post("/api/migrate", async (req, res) => {
  try {
    const validated = FullMigrateInputSchema.safeParse(req.body);
    if (!validated.success) {
      res.status(400).json({ success: false, error: "Validation error", details: validated.error.flatten() });
      return;
    }

    const { sourceFiles, sourceFramework, targetFramework } = validated.data;
    const ai = getGeminiClient();

    console.log(`Starting combined migration from ${sourceFramework} to ${targetFramework}...`);

    // --- PHASE 1: ANALYSIS ---
    const fileListFormatted = sourceFiles
      .map((f) => `--- FILE: ${f.path} ---\n${f.content}\n--- END FILE ---`)
      .join("\n\n");

    const analysisPrompt = `Perform a complete migration assessment from ${sourceFramework} to ${targetFramework} on the following codebase:\n\n${fileListFormatted}`;
    const analysisResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: analysisPrompt,
      config: {
        systemInstruction: `You are an elite software architect specialized in code migration. Analyze the files, technology details, and breaking changes. Return structured JSON.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            sourceTechDetails: { type: Type.STRING },
            targetTechDetails: { type: Type.STRING },
            complexityRating: { type: Type.STRING },
            majorBreakingChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
            estimatedStepsCount: { type: Type.INTEGER }
          },
          required: ["summary", "sourceTechDetails", "targetTechDetails", "complexityRating", "majorBreakingChanges", "estimatedStepsCount"]
        }
      }
    });
    const analysis = JSON.parse(analysisResponse.text?.trim() || "{}");

    // --- PHASE 2: PLANNING ---
    const planPrompt = `Create a step-by-step migration plan from ${sourceFramework} to ${targetFramework} based on this analysis: ${analysis.summary}`;
    const planResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: planPrompt,
      config: {
        systemInstruction: `Create a step-by-step migration plan containing steps. Return structured JSON.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  complexity: { type: Type.STRING },
                  dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                  filesAffected: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["id", "title", "description", "complexity", "dependencies", "filesAffected"]
              }
            }
          },
          required: ["steps"]
        }
      }
    });
    const planResult = JSON.parse(planResponse.text?.trim() || "{}");
    const steps = planResult.steps || [];

    // --- PHASE 3: ONE-SHOT EXECUTION OF ALL FILES ---
    // Instead of looping individual steps and hitting token limits, we perform a robust whole-codebase conversion prompt that models the cumulative execution phase.
    const executionPrompt = `You are migrating this codebase from ${sourceFramework} to ${targetFramework}.
Plan Steps to resolve:
${steps.map((s: any) => `- [${s.id}] ${s.title}: ${s.description}`).join("\n")}

Original Codebase:
${fileListFormatted}

Generate and output the completely migrated target files. Cover all planned conversions. Return structured JSON matching the output schema.`;

    const executionResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: executionPrompt,
      config: {
        systemInstruction: `Convert the codebase perfectly to the target framework. Return a list of all migrated files. DO NOT TRUNCATE.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            migratedFiles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING, description: "Output path of migrated file (adjust extensions e.g. .ts, .tsx, etc. if needed)" },
                  content: { type: Type.STRING, description: "Full complete migrated source code" }
                },
                required: ["path", "content"]
              }
            }
          },
          required: ["migratedFiles"]
        }
      }
    });
    const executionResult = JSON.parse(executionResponse.text?.trim() || "{}");
    const migratedFiles = executionResult.migratedFiles || [];

    // --- PHASE 4: VERIFICATION ---
    const migratedFormatted = migratedFiles
      .map((f: any) => `--- MIGRATED FILE: ${f.path} ---\n${f.content}\n--- END MIGRATED ---`)
      .join("\n\n");

    const verificationPrompt = `Verify this migrated code from ${sourceFramework} to ${targetFramework}:\n\n${migratedFormatted}`;
    const verificationResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: verificationPrompt,
      config: {
        systemInstruction: `Analyze the final migrated files and check for leftover legacy items or fatal errors. Return a verification report in JSON.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            compiled: { type: Type.BOOLEAN },
            score: { type: Type.INTEGER },
            remainingIssues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  file: { type: Type.STRING },
                  line: { type: Type.INTEGER },
                  issue: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  fixSuggestion: { type: Type.STRING }
                },
                required: ["file", "line", "issue", "severity", "fixSuggestion"]
              }
            },
            reportSummary: { type: Type.STRING }
          },
          required: ["compiled", "score", "remainingIssues", "reportSummary"]
        }
      }
    });
    const verification = JSON.parse(verificationResponse.text?.trim() || "{}");

    // Complete response matching requirements
    res.json({
      success: true,
      analysis,
      plan: steps.map((s: any) => ({ ...s, status: "completed" })),
      migratedFiles: migratedFiles.map((f: any) => {
        // Find original content if match
        const orig = sourceFiles.find((sf) => sf.path.split(".")[0] === f.path.split(".")[0]);
        return {
          path: f.path,
          content: f.content,
          originalContent: orig ? orig.content : undefined,
        };
      }),
      verification,
    });
  } catch (error: any) {
    console.error("Combined Migrate Error:", error);
    res.status(500).json({ success: false, error: error.message || "Failed during combined migration" });
  }
});

// Serve frontend assets using Vite middleware or static files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
