import { useEffect, useRef, useState } from "react";
import {
  apiClient,
  getErrorMessage,
  isRequestCanceled,
} from "../lib/api";

export default function InputBar({
  messages, setMessages,
  selectedCompany, selectedYear,
  setLoading, loading,
}) {
  const [input, setInput] = useState("");
  const [useMapReduce, setUseMapReduce] = useState(false);
  const requestControllerRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  async function sendMessage() {
    const question = input.trim();
    if (!question || loading) return;

    const userMessage = { role: "user", content: question };
    const conversationHistory = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const controller = new AbortController();

    requestControllerRef.current = controller;
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setLoading(true);

    try {
      const response = await apiClient.post("/query", {
        question,
        conversation_history: conversationHistory,
        company: selectedCompany || null,
        year: selectedYear || null,
        use_map_reduce: useMapReduce,
      }, {
        signal: controller.signal,
      });

      const {
        answer = "No answer returned.",
        sources = [],
        mode = null,
      } = response.data ?? {};

      setMessages(prev => [
        ...prev,
        { role: "assistant", content: answer, sources, mode }
      ]);
    } catch (e) {
      if (isRequestCanceled(e)) {
        return;
      }

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: getErrorMessage(
            e,
            "Sorry, something went wrong. Please check that the API is running."
          ),
          sources: [],
          mode: "error",
        }
      ]);
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
        setLoading(false);
      }
    }
  }

  // send on Enter, new line on Shift+Enter
  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-surface dark:bg-navysurf">

      {/* map-reduce toggle */}
      <div className="flex items-center gap-2 mb-3">
        <button
          type="button"
          onClick={() => setUseMapReduce(!useMapReduce)}
          aria-pressed={useMapReduce}
          aria-label="Toggle deep analysis mode"
          className={`
            relative inline-flex h-5 w-9 items-center rounded-full transition-colors
            ${useMapReduce ? "bg-accent" : "bg-gray-300 dark:bg-gray-600"}
          `}
        >
          <span
            className={`
              inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform
              ${useMapReduce ? "translate-x-4" : "translate-x-1"}
            `}
          />
        </button>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {useMapReduce ? "Deep analysis" : "Quick answer"}
        </span>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          {useMapReduce
            ? "— slower, covers more of the document"
            : "— faster, best for specific questions"
          }
        </span>
      </div>

      {/* input row */}
      <div className="flex gap-3 items-end">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question about the document..."
          aria-label="Ask a question about the selected document"
          rows={1}
          disabled={loading}
          className="
            flex-1 resize-none rounded-xl px-4 py-3 text-sm
            bg-cream dark:bg-navy
            text-gray-800 dark:text-gray-200
            border border-gray-300 dark:border-gray-600
            focus:outline-none focus:ring-2 focus:ring-accent
            placeholder-gray-400 dark:placeholder-gray-500
            disabled:opacity-50
          "
          style={{ maxHeight: "120px" }}
          onInput={e => {
            // auto-grow textarea up to maxHeight
            e.target.style.height = "auto";
            e.target.style.height = e.target.scrollHeight + "px";
          }}
        />

        {/* send button */}
        <button
          type="button"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="
            flex-shrink-0 w-10 h-10 rounded-xl
            bg-accent hover:bg-blue-700
            disabled:opacity-40 disabled:cursor-not-allowed
            flex items-center justify-center
            transition-colors duration-150
          "
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-white">
            <path d="M2 8h12M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      {/* active filter indicator */}
      {selectedCompany && (
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
          Searching in: <span className="text-accent dark:text-accentdk">{selectedCompany} {selectedYear}</span>
        </p>
      )}
    </div>
  );
}
