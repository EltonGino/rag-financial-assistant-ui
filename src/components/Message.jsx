import ReactMarkdown, { defaultUrlTransform } from "react-markdown";

function getSafeHref(href) {
  if (typeof href !== "string") {
    return null;
  }

  const transformedHref = defaultUrlTransform(href);
  return transformedHref || null;
}

export default function Message({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex w-full mb-6 ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[75%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-2`}>

        {/* message bubble */}
        <div
          className={`
            px-4 py-3 rounded-2xl text-sm leading-relaxed
            ${isUser
              ? "bg-accent text-white rounded-tr-sm"
              : "bg-surface dark:bg-navysurf text-gray-800 dark:text-gray-200 rounded-tl-sm border border-gray-200 dark:border-gray-700"
            }
          `}
        >
          {isUser ? (
            // user messages are plain text
            <p>{message.content}</p>
          ) : (
            // assistant messages render markdown
            <ReactMarkdown
              components={{
                // style markdown elements to match the bubble
                p:      ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                ul:     ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                ol:     ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                li:     ({ children }) => <li className="text-sm">{children}</li>,
                strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                h3:     ({ children }) => <h3 className="font-semibold text-base mb-1">{children}</h3>,
                a: ({ href, children }) => {
                  const safeHref = getSafeHref(href);

                  if (!safeHref) {
                    return <span className="font-medium underline underline-offset-2">{children}</span>;
                  }

                  const isExternalLink =
                    safeHref.startsWith("http://") ||
                    safeHref.startsWith("https://") ||
                    safeHref.startsWith("mailto:");

                  return (
                    <a
                      href={safeHref}
                      className="text-accent dark:text-accentdk underline underline-offset-2 break-all"
                      target={isExternalLink ? "_blank" : undefined}
                      rel={isExternalLink ? "noopener noreferrer nofollow" : undefined}
                    >
                      {children}
                    </a>
                  );
                },
              }}
              urlTransform={defaultUrlTransform}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {/* source citation chips — only on assistant messages */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-1">
            {message.sources.map((source, i) => (
              <span
                key={`${source.page_number ?? "page"}-${source.source_id ?? i}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-blue-50 dark:bg-blue-900/30 text-accent dark:text-accentdk border border-blue-200 dark:border-blue-800"
              >
                {/* page icon */}
                <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
                  <path d="M2 0h4.5L9 2.5V10H2V0zm4 0v2.5H8.5M3 4h4M3 6h4M3 8h2" stroke="currentColor" strokeWidth="0.5" fill="none"/>
                </svg>
                p.{source.page_number}
              </span>
            ))}
          </div>
        )}

        {/* mode badge — shows if map_reduce was used */}
        {!isUser && message.mode === "map_reduce" && (
          <span className="text-xs text-gray-400 dark:text-gray-500 px-1">
            Deep analysis mode
          </span>
        )}
      </div>
    </div>
  );
}
