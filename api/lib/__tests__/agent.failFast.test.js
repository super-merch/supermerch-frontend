import { afterEach, describe, expect, it, vi } from "vitest";

// Regression coverage for the chatbot making visitors wait ~11s for an error
// when the OpenAI account was out of credit: a 429 "insufficient_quota" (and
// a missing API key) used to be retried 4 times. They can't succeed on retry,
// so they must now fail on the first attempt.

const createMock = vi.fn();
// Records the options the client was built with: the real SDK retries 429s
// internally unless maxRetries is 0, and a plain mock would hide that.
const constructorMock = vi.fn();
vi.mock("openai", () => ({
  default: class {
    constructor(opts) {
      constructorMock(opts);
      this.chat = { completions: { create: (...args) => createMock(...args) } };
    }
  },
}));
vi.mock("../tools.js", () => ({ runTool: vi.fn() }));

const ORIGINAL_KEY = process.env.OPENAI_API_KEY;

afterEach(() => {
  createMock.mockReset();
  constructorMock.mockReset();
  vi.useRealTimers();
  vi.restoreAllMocks();
  if (ORIGINAL_KEY === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = ORIGINAL_KEY;
  vi.resetModules();
});

describe("runAgent fails fast on account problems", () => {
  it("does not retry a 429 insufficient_quota", async () => {
    process.env.OPENAI_API_KEY = "sk-test";
    createMock.mockRejectedValue(Object.assign(new Error("429 You exceeded your current quota"), {
      status: 429,
      code: "insufficient_quota",
    }));
    const { runAgent } = await import("../agent.js");
    await expect(runAgent({ userMessage: "hi" })).rejects.toMatchObject({ code: "insufficient_quota" });
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("turns off the OpenAI SDK's own retries so only our loop retries", async () => {
    process.env.OPENAI_API_KEY = "sk-test";
    createMock.mockRejectedValue(Object.assign(new Error("429 quota"), { status: 429, code: "insufficient_quota" }));
    const { runAgent } = await import("../agent.js");
    await runAgent({ userMessage: "hi" }).catch(() => {});
    expect(constructorMock).toHaveBeenCalledTimes(1);
    expect(constructorMock.mock.calls[0][0]).toMatchObject({ maxRetries: 0 });
    // No per-request option may switch SDK retries back on.
    for (const [, requestOpts] of createMock.mock.calls) {
      expect(requestOpts?.maxRetries ?? 0).toBe(0);
    }
  });

  it("still retries an ordinary 429 rate limit in our own loop", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.OPENAI_API_KEY = "sk-test";
    createMock.mockRejectedValue(Object.assign(new Error("429 Rate limit reached"), {
      status: 429,
      code: "rate_limit_exceeded",
    }));
    const { runAgent } = await import("../agent.js");
    const result = expect(runAgent({ userMessage: "hi" })).rejects.toMatchObject({ code: "rate_limit_exceeded" });
    await vi.runAllTimersAsync();
    await result;
    expect(createMock).toHaveBeenCalledTimes(4); // MAX_ATTEMPTS
  });

  it("retries a 502 in our own loop and recovers", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.OPENAI_API_KEY = "sk-test";
    async function* okStream() {
      yield { choices: [{ delta: { content: "Hello! How can I help with your merch today?" }, finish_reason: "stop" }] };
    }
    createMock
      .mockRejectedValueOnce(Object.assign(new Error("502 Bad Gateway"), { status: 502 }))
      .mockResolvedValueOnce(okStream());
    const { runAgent } = await import("../agent.js");
    const pending = runAgent({ userMessage: "hi" });
    await vi.runAllTimersAsync();
    const { reply } = await pending;
    expect(reply).toMatch(/How can I help/);
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry when OPENAI_API_KEY is missing", async () => {
    delete process.env.OPENAI_API_KEY;
    const { runAgent } = await import("../agent.js");
    await expect(runAgent({ userMessage: "hi" })).rejects.toMatchObject({ code: "missing_api_key" });
    expect(createMock).not.toHaveBeenCalled();
  });
});
