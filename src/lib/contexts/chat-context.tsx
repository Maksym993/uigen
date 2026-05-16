"use client";

import {
  createContext,
  useContext,
  ReactNode,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useChat as useAIChat } from "@ai-sdk/react";
import { DefaultChatTransport, UIMessage } from "ai";
import { useFileSystem } from "./file-system-context";
import { setHasAnonWork } from "@/lib/anon-work-tracker";

interface ChatContextProps {
  projectId?: string;
  initialMessages?: UIMessage[];
}

interface ChatContextType {
  messages: UIMessage[];
  input: string;
  handleInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  status: string;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({
  children,
  projectId,
  initialMessages = [],
}: ChatContextProps & { children: ReactNode }) {
  const { fileSystem, handleToolCall } = useFileSystem();
  const [input, setInput] = useState("");
  const fileSystemRef = useRef(fileSystem);
  const projectIdRef = useRef(projectId);

  useEffect(() => {
    fileSystemRef.current = fileSystem;
  });
  useEffect(() => {
    projectIdRef.current = projectId;
  });

  const { messages, sendMessage, status } = useAIChat({
    messages: initialMessages,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => ({
        files: fileSystemRef.current.serialize(),
        projectId: projectIdRef.current,
      }),
    }),
  });

  const processedToolCallsRef = useRef(new Set<string>());

  useEffect(() => {
    for (const message of messages) {
      if (message.role !== "assistant") continue;
      const parts = (message as any).parts ?? [];
      for (const part of parts) {
        const isDynamicTool = part.type === "dynamic-tool";
        const isStaticTool = typeof part.type === "string" && part.type.startsWith("tool-");
        if ((isDynamicTool || isStaticTool) && part.state === "output-available") {
          const id: string = part.toolCallId;
          if (!processedToolCallsRef.current.has(id)) {
            processedToolCallsRef.current.add(id);
            const toolName: string = isDynamicTool ? part.toolName : part.type.slice("tool-".length);
            const rawInput = part.input;
            const args = typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput;
            handleToolCall({ toolName, args });
          }
        }
      }
    }
  }, [messages, handleToolCall]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value);
    },
    []
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = input.trim();
      if (!trimmed) return;
      sendMessage({ text: trimmed });
      setInput("");
    },
    [input, sendMessage]
  );

  useEffect(() => {
    if (!projectId && messages.length > 0) {
      setHasAnonWork(messages as any, fileSystem.serialize());
    }
  }, [messages, fileSystem, projectId]);

  return (
    <ChatContext.Provider
      value={{
        messages: messages as UIMessage[],
        input,
        handleInputChange,
        handleSubmit,
        status,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
