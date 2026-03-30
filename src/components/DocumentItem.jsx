export default function DocumentItem({ doc, selected, onClick, onDelete }) {
  const documentLabel = `${doc.company} ${doc.year}`.trim();

  return (
    <div className={`
      group flex items-center justify-between px-3 py-2 rounded-lg
      transition-colors duration-150
      ${selected
        ? "bg-accent text-white"
        : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-navysurf"
      }
    `}>
      {/* clickable area */}
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className="flex-1 min-w-0 text-left"
      >
        <div className="font-medium text-sm truncate">{doc.company}</div>
        <div className={`text-xs ${selected ? "text-blue-100" : "text-gray-400"}`}>
          {doc.year} · {doc.doc_type || "10-K"}
        </div>
      </button>

      {/* delete button — only visible on hover */}
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onDelete(doc); }}
        className={`
          ml-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity
          text-xs rounded px-1.5 py-0.5
          ${selected
            ? "hover:bg-white/20 text-white"
            : "hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500"
          }
        `}
        title="Remove document"
        aria-label={`Remove ${documentLabel} document`}
      >
        ✕
      </button>
    </div>
  );
}
