import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, Loader2, MessageSquare, Send, User, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { whatsappLink } from "@/lib/site";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  error?: boolean;
};

type GeminiChatResponse = {
  reply: string;
};

const WHATSAPP_NUMBER = "0595061092";
const WHATSAPP_URL = whatsappLink("Hello iAura, I need help from your AI assistant.");
const REQUEST_TIMEOUT_MS = 45_000;
const ERROR_MESSAGE =
  "Sorry, I couldn't reach the assistant right now. Please try again, or chat with our team on WhatsApp.";
const RATE_LIMIT_MESSAGE =
  "You've reached the chat limit. Please try again later, or chat with our team on WhatsApp.";
const UNAVAILABLE_MESSAGE = "The assistant is temporarily unavailable. Please try again shortly.";
const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm iAura's AI assistant. Ask me about products, repairs, delivery, pre-orders, or anything else you need.",
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readReply(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const reply = (data as Partial<GeminiChatResponse>).reply;
  return typeof reply === "string" ? reply.trim() : "";
}

function readHttpStatus(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const context = (error as { context?: unknown }).context;
  if (!context || typeof context !== "object") return null;
  const status = (context as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

async function invokeAssistant(userMessage: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("The assistant request timed out.")),
      REQUEST_TIMEOUT_MS,
    );
  });

  try {
    return await Promise.race([
      supabase.functions.invoke("gemini-chat", { body: { userMessage } }),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasUserMessage = messages.some((message) => message.role === "user");

  // Tap anywhere outside the chat (or press Escape) to close it. The conversation is kept.
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      const target = event.target as Element | null;
      if (target?.closest("#ai-chat-window, #ai-chat-toggle")) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const userMessage = input.trim();
    if (!userMessage || loading) return;

    setMessages((current) => [...current, { id: makeId(), role: "user", content: userMessage }]);
    setInput("");
    setLoading(true);

    try {
      const { data, error } = await invokeAssistant(userMessage);
      if (error) throw error;

      const reply = readReply(data);
      if (!reply) throw new Error("The gemini-chat function returned no reply.");

      setMessages((current) => [...current, { id: makeId(), role: "assistant", content: reply }]);
    } catch (error) {
      console.error("Chat assistant request failed", error);
      const status = readHttpStatus(error);
      const content =
        status === 429 ? RATE_LIMIT_MESSAGE : status === 503 ? UNAVAILABLE_MESSAGE : ERROR_MESSAGE;
      setMessages((current) => [
        ...current,
        { id: makeId(), role: "assistant", content, error: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {open ? (
        <section
          id="ai-chat-window"
          role="dialog"
          aria-label="iAura AI assistant"
          className="fixed inset-x-3 bottom-36 z-40 flex h-[min(65vh,32rem)] max-h-[calc(100dvh-10rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-[var(--shadow-lift)] sm:inset-x-auto sm:right-6 sm:w-[390px] md:bottom-24"
        >
          <div className="flex items-center gap-3 border-b border-border bg-primary px-4 py-3 text-primary-foreground">
            <span className="grid size-9 place-items-center rounded-full bg-primary-foreground/15">
              <Bot className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">iAura Assistant</p>
              <p className="text-[11px] opacity-80">Online • replies instantly</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="grid size-8 place-items-center rounded-full transition-colors hover:bg-primary-foreground/15"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-surface px-4 py-4" aria-live="polite">
            {!hasUserMessage ? (
              <div
                role="note"
                aria-label="AI chat privacy notice"
                className="rounded-xl border border-border bg-background p-3 text-xs leading-relaxed text-muted-foreground"
              >
                <p className="font-semibold text-foreground">Before you chat</p>
                <p className="mt-1">
                  Messages are sent through iAura's backend to Google Gemini to generate replies.
                  Only your latest message is sent; chat history and attachments are not sent. The
                  app does not save chat transcripts.
                </p>
                <p className="mt-1">
                  Do not enter passwords, OTPs, payment details, Mobile Money PINs, or other
                  sensitive personal information.
                </p>
                <p className="mt-2">
                  <Link
                    to="/privacy"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Read our Privacy Policy
                  </Link>
                </p>
              </div>
            ) : null}

            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={message.id}
                  className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser ? (
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Bot className="size-4" />
                    </span>
                  ) : null}
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : message.error
                          ? "rounded-bl-md border border-destructive/30 bg-destructive/5 text-foreground"
                          : "rounded-bl-md border border-border bg-background text-foreground"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    {message.error ? (
                      <a
                        href={WHATSAPP_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center rounded-lg bg-brand-green px-3 py-2 text-xs font-bold text-brand-green-foreground transition-opacity hover:opacity-90"
                      >
                        Chat on WhatsApp • {WHATSAPP_NUMBER}
                      </a>
                    ) : null}
                  </div>
                  {isUser ? (
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-background">
                      <User className="size-4" />
                    </span>
                  ) : null}
                </div>
              );
            })}

            {loading ? (
              <div className="flex items-end gap-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Bot className="size-4" />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-background px-3.5 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Thinking...
                </div>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-border bg-background p-3">
            <label htmlFor="ai-chat-input" className="sr-only">
              Message the iAura assistant
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id="ai-chat-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about a product or repair..."
                autoComplete="off"
                disabled={loading}
                className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={loading || input.trim().length === 0}
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <button
        id="ai-chat-toggle"
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={open}
        aria-controls="ai-chat-window"
        className="fixed bottom-20 right-4 z-40 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-lift)] transition-transform hover:scale-105 active:scale-95 md:bottom-6 md:right-6"
      >
        {open ? <X className="size-6" /> : <MessageSquare className="size-6" />}
      </button>
    </>
  );
}
