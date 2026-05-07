import { useState, useRef, useEffect } from "react";
import { X, Send, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface MistiChatProps {
  onClose: () => void;
}

export function MistiChat({ onClose }: MistiChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I am Misti AI, your supermarket business assistant. I can help you analyze sales, monitor inventory, and provide business insights. How can I help you today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setStreamingContent("");

    try {
      const history = newMessages.slice(0, -1);
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationHistory: history,
        }),
      });

      if (!resp.ok) throw new Error("Failed to get response");
      if (!resp.body) throw new Error("No response body");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.done) {
                setMessages(prev => [...prev, { role: "assistant", content: full }]);
                setStreamingContent("");
              } else if (data.content) {
                full += data.content;
                setStreamingContent(full);
              }
            } catch {
              // ignore parse errors
            }
          }
        }
      }
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, I encountered an error. Please try again." }]);
      setStreamingContent("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed bottom-24 right-6 w-96 h-[520px] z-50 flex flex-col rounded-xl border border-border shadow-2xl overflow-hidden"
      style={{
        background: "hsl(var(--card))",
        boxShadow: "0 0 40px hsl(230 100% 65% / 0.15), 0 20px 60px rgba(0,0,0,0.5)",
      }}
      data-testid="misti-chat-panel"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border"
        style={{ background: "hsl(230 100% 65% / 0.1)" }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">Misti AI</p>
            <p className="text-xs text-muted-foreground">Business Intelligence Assistant</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} data-testid="close-chat">
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex gap-2", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
              msg.role === "assistant" ? "bg-primary" : "bg-secondary"
            )}>
              {msg.role === "assistant"
                ? <Bot className="w-3.5 h-3.5 text-primary-foreground" />
                : <User className="w-3.5 h-3.5 text-secondary-foreground" />}
            </div>
            <div className={cn(
              "max-w-[75%] rounded-xl px-3 py-2 text-sm leading-relaxed",
              msg.role === "assistant"
                ? "bg-secondary text-secondary-foreground"
                : "bg-primary text-primary-foreground"
            )}>
              {msg.content}
            </div>
          </div>
        ))}

        {streamingContent && (
          <div className="flex gap-2 flex-row">
            <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 bg-primary">
              <Bot className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <div className="max-w-[75%] rounded-xl px-3 py-2 text-sm leading-relaxed bg-secondary text-secondary-foreground">
              {streamingContent}
              <span className="inline-block w-1 h-3.5 bg-primary ml-0.5 animate-pulse rounded-sm" />
            </div>
          </div>
        )}

        {loading && !streamingContent && (
          <div className="flex gap-2 flex-row">
            <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 bg-primary">
              <Bot className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <div className="max-w-[75%] rounded-xl px-3 py-2 text-sm bg-secondary text-secondary-foreground">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border flex gap-2">
        <Input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          placeholder="Ask Misti AI..."
          disabled={loading}
          data-testid="chat-input"
          className="flex-1 text-sm"
        />
        <Button
          size="icon"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          data-testid="send-chat"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
