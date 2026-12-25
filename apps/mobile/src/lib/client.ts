// Edit this file in contracts/, then run "npm run sync" to copy it into both apps.
/** Every request that the website and the Android app send to the KothaBolo backend. */
import type { components } from "./api-types";

type Schemas = components["schemas"];
export type Health = Schemas["HealthResponse"];
export type Setup = Schemas["SetupResponse"];
export type Config = Schemas["PublicConfig"];
export type Me = Schemas["Me"];
export type Subscription = Schemas["SubscriptionInfo"];
export type Conversation = Schemas["Conversation"];
export type ConversationDetail = Schemas["ConversationDetail"];
export type NewConversation = Schemas["NewConversation"];
export type Message = Schemas["Message"];
export type Turn = Schemas["Turn"];
export type SpokenLine = Schemas["SpokenLine"];
export type Correction = Schemas["Correction"];
export type GrammarResult = Schemas["GrammarResult"];
export type Pattern = Schemas["Pattern"];
export type Word = Schemas["Word"];
export type SavedWord = Schemas["SavedWord"];
export type QuizQuestion = Schemas["QuizQuestion"];
export type PronunciationResult = Schemas["PronunciationResult"];
export type TodaysChallenge = Schemas["TodaysChallenge"];
export type Completion = Schemas["Completion"];
export type Progress = Schemas["Progress"];

/** What was recorded. Browsers have a Blob. In the Android app, Expo reads the bytes of a file. */
type Audio = Blob | { name: string; type: string; bytes: () => Promise<Uint8Array> };
export type Recording = { audio: Audio; seconds: number };

/** An error whose message is safe to show to the student. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";

const NORMAL_MS = 20_000;
/** The tutor thinks before it answers, and reports take longest. */
const TUTOR_MS = 90_000;

type Request = {
  method?: string;
  json?: unknown;
  form?: FormData;
  timeout?: number;
  /** Lets the request finish even when the student closes the page. */
  keepalive?: boolean;
};

type Options = {
  /** The backend's address. The Android app can change it while it runs. */
  url: () => string;
  /** Returns the login token, or null when nobody is logged in. */
  token: () => Promise<string | null>;
  /** Called when the backend no longer accepts the login. */
  onLoggedOut: () => void;
};

function speechForm({ audio }: Recording, fields: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  form.append("audio", audio as Blob);
  return form;
}

export function createClient({ url, token, onLoggedOut }: Options) {
  async function send<T>(path: string, request: Request = {}): Promise<T> {
    const { method = "GET", json, form, timeout = NORMAL_MS, keepalive } = request;
    const headers: Record<string, string> = {};
    const login = await token();
    if (login) headers.Authorization = `Bearer ${login}`;
    if (json !== undefined) headers["Content-Type"] = "application/json";

    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), timeout);
    try {
      const response = await fetch(`${url()}/api/v1${path}`, {
        method,
        headers,
        body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
        cache: "no-store",
        signal: stop.signal,
        keepalive,
      });
      if (response.status === 204) return undefined as T;
      if (response.ok) return (await response.json()) as T;
      const body = (await response.json().catch(() => null)) as Schemas["ErrorResponse"] | null;
      if (login && body?.error?.code === "not_logged_in") onLoggedOut();
      throw new ApiError(
        body?.error?.code ?? "request_failed",
        body?.error?.message ?? "KothaBolo could not answer. Please try again.",
      );
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw stop.signal.aborted
        ? new ApiError("too_slow", "This is taking too long. Please try again.")
        : new ApiError("offline", "KothaBolo could not be reached. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
    }
  }

  const get = <T>(path: string) => send<T>(path);
  const post = <T>(path: string, json: unknown = {}, more: Request = {}) =>
    send<T>(path, { method: "POST", json, ...more });
  const ask = <T>(path: string, json: unknown = {}) => post<T>(path, json, { timeout: TUTOR_MS });
  const speak = <T>(path: string, recording: Recording, fields: Record<string, string> = {}) =>
    send<T>(path, { method: "POST", form: speechForm(recording, fields), timeout: TUTOR_MS });

  return {
    health: () => get<Health>("/health"),
    setup: () => get<Setup>("/setup"),
    config: () => get<Config>("/config"),

    me: () => get<Me>("/me"),
    rename: (display_name: string) => send<Me>("/me", { method: "PATCH", json: { display_name } }),
    changePreferences: (json: Partial<Me["preferences"]>) =>
      send<Me>("/me/preferences", { method: "PATCH", json }),
    deleteLearningData: () =>
      send<void>("/me/learning-data", { method: "DELETE", json: { confirm: "DELETE" } }),
    deleteAccount: () => send<void>("/me", { method: "DELETE", json: { confirm: "DELETE" } }),
    subscription: () => get<Subscription>("/subscription"),

    startConversation: (choices: NewConversation) => post<Conversation>("/conversations", choices),
    conversations: (before?: string) =>
      get<Conversation[]>(`/conversations${before ? `?before=${encodeURIComponent(before)}` : ""}`),
    conversation: (id: string) => get<ConversationDetail>(`/conversations/${id}`),
    deleteConversation: (id: string) => send<void>(`/conversations/${id}`, { method: "DELETE" }),
    opening: (id: string) => ask<Message>(`/conversations/${id}/opening`),
    say: (id: string, client_id: string, text: string) =>
      ask<Turn>(`/conversations/${id}/messages`, { client_id, text }),
    sayAloud: (id: string, client_id: string, recording: Recording) =>
      speak<Turn>(`/conversations/${id}/speech`, recording, {
        client_id,
        seconds: String(Math.max(1, Math.round(recording.seconds))),
      }),
    startCall: (id: string) => post<Schemas["CallAnswer"]>(`/conversations/${id}/call`, {}, { timeout: 40_000 }),
    leaveCall: (id: string) => post<void>(`/conversations/${id}/call/end`, {}, { keepalive: true }),
    saveLines: (id: string, lines: SpokenLine[]) =>
      post<void>(`/conversations/${id}/lines`, { lines }, { keepalive: true }),
    endConversation: (id: string) => ask<ConversationDetail>(`/conversations/${id}/end`),
    writeReport: (id: string) => ask<ConversationDetail>(`/conversations/${id}/report`),

    checkGrammar: (text: string) => ask<GrammarResult>("/grammar/check", { text }),
    patterns: () => get<Pattern[]>("/grammar/patterns"),
    corrections: () => get<Correction[]>("/grammar/corrections"),

    dailyWords: () => get<Word[]>("/vocabulary/daily"),
    savedWords: () => get<SavedWord[]>("/vocabulary/saved"),
    saveWord: (id: string) => send<void>(`/vocabulary/saved/${id}`, { method: "PUT" }),
    removeWord: (id: string) => send<void>(`/vocabulary/saved/${id}`, { method: "DELETE" }),
    reviewWord: (id: string, correct: boolean) =>
      post<void>(`/vocabulary/saved/${id}/review`, { correct }),
    quiz: () => get<QuizQuestion[]>("/vocabulary/quiz"),

    pronounce: (target: string, recording: Recording) =>
      speak<PronunciationResult>("/pronunciation", recording, { target }),
    pronunciationAttempts: () => get<PronunciationResult[]>("/pronunciation"),

    todaysChallenge: () => get<TodaysChallenge>("/challenges/today"),
    answerChallenge: (text: string) => ask<Completion>("/challenges/today/text", { text }),
    answerChallengeAloud: (recording: Recording) =>
      speak<Completion>("/challenges/today/speech", recording),
    finishedChallenges: () => get<Completion[]>("/challenges/history"),

    progress: () => get<Progress>("/progress"),
  };
}

export type Client = ReturnType<typeof createClient>;
