const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(
  /\/+$/,
  ""
);

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  timezone: string;
  createdAt: string;
}

export type ExerciseType = "sudoku" | "visual_memory" | "color_memory";

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  isStreakLost: boolean;
  routineDay: number;
}

export interface SudokuPayload {
  grid: number[][];
  difficulty: "easy" | "medium" | "hard";
  clueCount: number;
}

export interface VisualMemoryCell {
  index: number;
  row: number;
  col: number;
  positionLabel: string;
  iconId: string;
  iconLabel: string;
  iconKey: string;
  bgColorName: string;
  bgColorHex: string;
}

export interface VisualMemoryOption {
  value: string;
  label: string;
  iconKey?: string;
  hex?: string;
}

export interface VisualMemoryQuestion {
  id: string;
  prompt: string;
  type: "icon" | "color";
  targetIndex: number;
  options: VisualMemoryOption[];
}

export interface VisualMemoryPayload {
  grid: VisualMemoryCell[];
  questions: VisualMemoryQuestion[];
}

export interface ColorOption {
  name: string;
  hex: string;
}

export interface ColorMemoryPayload {
  palette: ColorOption[];
  pattern: string[];
  totalStages: number;
}

export interface ChallengeSessionState {
  answeredIds?: string[];
  currentStage?: number;
  sessionComplete?: boolean;
}

export interface DailyChallenge {
  id: string;
  challengeDate: string;
  routineDay: number;
  exerciseType: ExerciseType;
  status: "pending" | "completed";
  observationDurationSec: number | null;
  payload: SudokuPayload | VisualMemoryPayload | ColorMemoryPayload;
  sessionState: ChallengeSessionState;
  selectionMode: string;
  completedAt: string | null;
}

export interface WeeklyChoices {
  limit: number;
  used: number;
  remaining: number;
  weekStart: string;
}

export interface TodayChallengeResponse {
  challenge: DailyChallenge;
  streak: StreakSummary;
  weeklyChoices?: WeeklyChoices;
}

export interface VerifyRecallResponse {
  questionId: string;
  correct: boolean;
  correctAnswer: string;
  allAnswered: boolean;
}

export interface VerifyColorStageResponse {
  stage: number;
  lockedPositions: number[];
  stageComplete: boolean;
  nextStage: number;
  boardResetRequired: boolean;
  sessionComplete: boolean;
}

export interface HistoryItem {
  id: string;
  challengeDate: string;
  routineDay: number;
  exerciseType: ExerciseType;
  status: "pending" | "completed";
  completedAt: string | null;
}

export interface HistoryResponse {
  items: HistoryItem[];
  total: number;
}

export type AIProvider = "gemini" | "openrouter" | "nvidia" | "openai_compatible";

export interface AISettings {
  enabled: boolean;
  provider: AIProvider;
  model: string;
  baseUrl: string | null;
  hasApiKey: boolean;
  encryptionConfigured: boolean;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Request failed (${res.status})`;
    const code = data?.error?.code as string | undefined;
    throw new ApiError(message, res.status, code);
  }
  return data as T;
}

export function formatExerciseLabel(type: ExerciseType): string {
  switch (type) {
    case "sudoku":
      return "Sudoku";
    case "visual_memory":
      return "Spatial Memory";
    case "color_memory":
      return "Colour Reconstruction";
  }
}
