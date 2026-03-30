import { useEffect, useRef } from "react";
import Message from "./Message";

export default function ChatArea({ messages, loading }) {
  const bottomRef = useRef(null);

  // scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">

      {/* empty state — shown before any messages */}
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 dark:bg-accentdk/10 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-accent dark:text-accentdk">
              <path d="M9 12h6M9 16h4M5 8h14M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6z"/>
            </svg>
          </div>
          <div>
            <p className="font-medium text-gray-700 dark:text-gray-300 text-sm">
              AI Document Assistant
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-xs">
              Upload a financial document or select one from the sidebar, then ask any question about it.
            </p>
          </div>
          {/* example questions */}
          <div className="flex flex-col gap-2 mt-2">
            {[
              "What was the total revenue in 2015?",
              "What are the main risk factors?",
              "What acquisitions were made this year?",
            ].map((q, i) => (
              <div
                key={i}
                className="text-xs px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 bg-surface dark:bg-navysurf"
              >
                {q}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* message list */}
      {messages.map((msg, i) => (
        <Message key={i} message={msg} />
      ))}

      {/* loading indicator — shown while waiting for API */}
      {loading && (
        <div className="flex justify-start mb-6">
          <div className="bg-surface dark:bg-navysurf border border-gray-200 dark:border-gray-700 rounded-2xl rounded-tl-sm px-4 py-3">
            <div className="flex gap-1.5 items-center">
              {/* three animated dots */}
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-accent dark:bg-accentdk animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* invisible anchor — scrolled into view on new messages */}
      <div ref={bottomRef} />
    </div>
  );
}