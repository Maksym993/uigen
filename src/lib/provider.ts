import { anthropic } from "@ai-sdk/anthropic";
import { LanguageModelV2 } from "@ai-sdk/provider";

const MODEL = "claude-haiku-4-5";

type StreamPart =
  | { type: "stream-start"; warnings: [] }
  | { type: "text-start"; id: string }
  | { type: "text-delta"; id: string; delta: string }
  | { type: "text-end"; id: string }
  | { type: "tool-call"; toolCallId: string; toolName: string; input: string }
  | { type: "finish"; finishReason: "tool-calls" | "stop"; usage: { inputTokens: number; outputTokens: number; totalTokens: number } };

export class MockLanguageModel implements LanguageModelV2 {
  readonly specificationVersion = "v2" as const;
  readonly provider = "mock";
  readonly modelId: string;
  readonly supportedUrls = {};

  constructor(modelId: string) {
    this.modelId = modelId;
  }

  private async delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private extractUserPrompt(messages: any[]): string {
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.role === "user") {
        const content = message.content;
        if (Array.isArray(content)) {
          return content
            .filter((p: any) => p.type === "text")
            .map((p: any) => p.text)
            .join(" ");
        } else if (typeof content === "string") {
          return content;
        }
      }
    }
    return "";
  }

  private async *generateMockStream(
    messages: any[],
    userPrompt: string
  ): AsyncGenerator<StreamPart> {
    const toolMessageCount = messages.filter(
      (m) => m.role === "tool" || (m.role === "assistant" && Array.isArray(m.content) && m.content.some((p: any) => p.type === "tool-result"))
    ).length;

    const promptLower = userPrompt.toLowerCase();
    let componentType = "counter";
    let componentName = "Counter";

    if (promptLower.includes("form")) {
      componentType = "form";
      componentName = "ContactForm";
    } else if (promptLower.includes("card") || promptLower.includes("kart")) {
      componentType = "card";
      componentName = "Card";
    }

    yield { type: "stream-start", warnings: [] };

    if (toolMessageCount === 1) {
      const text = `I'll create a ${componentName} component for you.`;
      yield { type: "text-start", id: "t1" };
      for (const char of text) {
        yield { type: "text-delta", id: "t1", delta: char };
        await this.delay(20);
      }
      yield { type: "text-end", id: "t1" };
      yield {
        type: "tool-call",
        toolCallId: "call_1",
        toolName: "str_replace_editor",
        input: JSON.stringify({
          command: "create",
          path: `/components/${componentName}.jsx`,
          file_text: this.getComponentCode(componentType),
        }),
      };
      yield { type: "finish", finishReason: "tool-calls", usage: { inputTokens: 50, outputTokens: 30, totalTokens: 80 } };
      return;
    }

    if (toolMessageCount === 2) {
      const text = `Now let me enhance the component with better styling.`;
      yield { type: "text-start", id: "t1" };
      for (const char of text) {
        yield { type: "text-delta", id: "t1", delta: char };
        await this.delay(20);
      }
      yield { type: "text-end", id: "t1" };
      yield {
        type: "tool-call",
        toolCallId: "call_2",
        toolName: "str_replace_editor",
        input: JSON.stringify({
          command: "str_replace",
          path: `/components/${componentName}.jsx`,
          old_str: this.getOldStringForReplace(componentType),
          new_str: this.getNewStringForReplace(componentType),
        }),
      };
      yield { type: "finish", finishReason: "tool-calls", usage: { inputTokens: 50, outputTokens: 30, totalTokens: 80 } };
      return;
    }

    if (toolMessageCount === 0) {
      const text = `This is a static response. Set an Anthropic API key in .env to use Claude. Let me create an App.jsx to display the component.`;
      yield { type: "text-start", id: "t1" };
      for (const char of text) {
        yield { type: "text-delta", id: "t1", delta: char };
        await this.delay(12);
      }
      yield { type: "text-end", id: "t1" };
      yield {
        type: "tool-call",
        toolCallId: "call_3",
        toolName: "str_replace_editor",
        input: JSON.stringify({
          command: "create",
          path: "/App.jsx",
          file_text: this.getAppCode(componentName),
        }),
      };
      yield { type: "finish", finishReason: "tool-calls", usage: { inputTokens: 50, outputTokens: 30, totalTokens: 80 } };
      return;
    }

    if (toolMessageCount >= 3) {
      const text = `Perfect! I've created:\n\n1. **${componentName}.jsx** - A fully-featured ${componentType} component\n2. **App.jsx** - The main app file\n\nThe component is now ready to use.`;
      yield { type: "text-start", id: "t1" };
      for (const char of text) {
        yield { type: "text-delta", id: "t1", delta: char };
        await this.delay(25);
      }
      yield { type: "text-end", id: "t1" };
      yield { type: "finish", finishReason: "stop", usage: { inputTokens: 50, outputTokens: 50, totalTokens: 100 } };
    }
  }

  private getComponentCode(componentType: string): string {
    switch (componentType) {
      case "form":
        return `import React, { useState } from 'react';

const ContactForm = () => {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleSubmit = (e) => { e.preventDefault(); setSent(true); };

  return (
    <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl p-8 ring-1 ring-white/10 overflow-hidden max-w-md w-full">
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="relative">
        <span className="inline-block text-[10px] font-semibold tracking-widest uppercase text-violet-400 bg-violet-500/10 border border-violet-500/20 px-3 py-1 rounded-full mb-5">
          Get in touch
        </span>
        <h2 className="text-2xl font-black tracking-tight text-white mb-1">Send us a message</h2>
        <p className="text-slate-400 text-sm mb-7">We'll get back to you within 24 hours.</p>
        {sent ? (
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-5 py-4">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <p className="text-emerald-300 text-sm font-medium">Message sent — thank you!</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold tracking-wide text-slate-400 uppercase mb-1.5">Name</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Your name"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/25 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold tracking-wide text-slate-400 uppercase mb-1.5">Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="you@example.com"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/25 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold tracking-wide text-slate-400 uppercase mb-1.5">Message</label>
              <textarea name="message" value={formData.message} onChange={handleChange} required rows={4} placeholder="What's on your mind?"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/25 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all text-sm resize-none" />
            </div>
            <button type="submit"
              className="w-full py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white font-semibold rounded-xl hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-150 shadow-[0_4px_20px_rgba(139,92,246,0.35)] text-sm">
              Send Message →
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ContactForm;`;

      case "card":
        return `import React from 'react';

const Card = ({ title = "Ship faster than ever", description = "The all-in-one platform that helps modern teams design, build, and launch remarkable products.", badge = "New" }) => {
  return (
    <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl p-8 ring-1 ring-white/10 overflow-hidden max-w-sm w-full">
      <div className="absolute -top-20 -right-20 w-56 h-56 bg-violet-600/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="relative">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-violet-400 bg-violet-500/10 border border-violet-500/20 px-3 py-1 rounded-full mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
          {badge}
        </span>
        <h3 className="text-2xl font-black tracking-tight leading-[1.1] text-white mb-3">{title}</h3>
        <p className="text-slate-400 text-sm leading-relaxed mb-7">{description}</p>
        <div className="flex items-center gap-3">
          <button className="flex-1 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 shadow-[0_4px_20px_rgba(139,92,246,0.35)]">
            Get Started
          </button>
          <button className="px-4 py-3 border border-white/10 text-slate-300 text-sm font-semibold rounded-xl hover:bg-white/5 transition-colors">
            Learn more
          </button>
        </div>
      </div>
    </div>
  );
};

export default Card;`;

      default:
        return `import { useState } from 'react';

const Counter = () => {
  const [count, setCount] = useState(0);
  const isPositive = count > 0;
  const isNegative = count < 0;
  return (
    <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl p-8 ring-1 ring-white/10 overflow-hidden max-w-xs w-full">
      <div className="absolute -top-16 -right-16 w-48 h-48 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="relative text-center">
        <span className="text-[10px] font-semibold tracking-widest uppercase text-slate-500">Counter</span>
        <div className={\`mt-4 text-7xl font-black tracking-tighter transition-colors duration-300 \${isPositive ? 'text-violet-400' : isNegative ? 'text-rose-400' : 'text-white'}\`}>
          {count > 0 ? '+' : ''}{count}
        </div>
        <div className="mt-8 flex gap-2 justify-center">
          <button onClick={() => setCount(c => c - 1)}
            className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-lg font-bold hover:bg-rose-500/20 hover:border-rose-500/30 hover:text-rose-300 active:scale-95 transition-all duration-150">
            −
          </button>
          <button onClick={() => setCount(0)}
            className="px-4 h-11 rounded-xl bg-white/5 border border-white/10 text-slate-400 text-xs font-semibold tracking-wide uppercase hover:bg-white/10 active:scale-95 transition-all duration-150">
            Reset
          </button>
          <button onClick={() => setCount(c => c + 1)}
            className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-lg font-bold hover:bg-violet-500/20 hover:border-violet-500/30 hover:text-violet-300 active:scale-95 transition-all duration-150">
            +
          </button>
        </div>
      </div>
    </div>
  );
};

export default Counter;`;
    }
  }

  private getOldStringForReplace(componentType: string): string {
    switch (componentType) {
      case "form": return "        <span className=\"inline-block text-[10px] font-semibold tracking-widest uppercase text-violet-400 bg-violet-500/10 border border-violet-500/20 px-3 py-1 rounded-full mb-5\">";
      case "card": return "        <span className=\"inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-violet-400 bg-violet-500/10 border border-violet-500/20 px-3 py-1 rounded-full mb-6\">";
      default: return "        <span className=\"text-[10px] font-semibold tracking-widest uppercase text-slate-500\">Counter</span>";
    }
  }

  private getNewStringForReplace(componentType: string): string {
    switch (componentType) {
      case "form": return "        <span className=\"inline-block text-[10px] font-semibold tracking-widest uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full mb-5\">";
      case "card": return "        <span className=\"inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full mb-6\">";
      default: return "        <span className=\"text-[10px] font-semibold tracking-widest uppercase text-violet-400\">Counter</span>";
    }
  }

  private getAppCode(componentName: string): string {
    if (componentName === "Card") {
      return `import Card from '@/components/Card';

export default function App() {
  return (
    <div className="min-h-screen bg-[#070711] flex items-center justify-center p-8">
      <Card />
    </div>
  );
}`;
    }
    if (componentName === "ContactForm") {
      return `import ContactForm from '@/components/ContactForm';

export default function App() {
  return (
    <div className="min-h-screen bg-[#070711] flex items-center justify-center p-8">
      <ContactForm />
    </div>
  );
}`;
    }
    return `import ${componentName} from '@/components/${componentName}';

export default function App() {
  return (
    <div className="min-h-screen bg-[#070711] flex items-center justify-center p-8">
      <${componentName} />
    </div>
  );
}`;
  }

  async doGenerate(options: Parameters<LanguageModelV2["doGenerate"]>[0]): Promise<Awaited<ReturnType<LanguageModelV2["doGenerate"]>>> {
    const userPrompt = this.extractUserPrompt(options.prompt);
    const parts: StreamPart[] = [];
    for await (const part of this.generateMockStream(options.prompt, userPrompt)) {
      parts.push(part);
    }

    const textParts = parts
      .filter((p) => p.type === "text-delta")
      .map((p) => (p as any).delta)
      .join("");

    const toolCalls = parts
      .filter((p) => p.type === "tool-call")
      .map((p) => p as any);

    const finishPart = parts.find((p) => p.type === "finish") as any;

    const content: any[] = [];
    if (textParts) content.push({ type: "text", text: textParts });
    for (const tc of toolCalls) content.push(tc);

    return {
      content,
      finishReason: finishPart?.finishReason ?? "stop",
      usage: finishPart?.usage ?? { inputTokens: 100, outputTokens: 200, totalTokens: 300 },
      warnings: [],
    };
  }

  async doStream(options: Parameters<LanguageModelV2["doStream"]>[0]): Promise<Awaited<ReturnType<LanguageModelV2["doStream"]>>> {
    const userPrompt = this.extractUserPrompt(options.prompt);
    const self = this;

    const stream = new ReadableStream<StreamPart>({
      async start(controller) {
        try {
          for await (const chunk of self.generateMockStream(options.prompt, userPrompt)) {
            controller.enqueue(chunk as any);
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return { stream: stream as any };
  }
}

export function getLanguageModel() {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (!apiKey || apiKey === "your-api-key-here") {
    console.log(
      "ANTHROPIC_API_KEY is not set. Using mock provider — responses will be canned. " +
        "Set a real key in .env to generate components with Claude."
    );
    return new MockLanguageModel("mock-" + MODEL);
  }

  return anthropic(MODEL);
}
