import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import InputBar from "./components/InputBar";

function getInitialDarkMode() {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    return window.localStorage.getItem("darkMode") === "true";
  } catch {
    return false;
  }
}

export default function App() {
  // dark mode state, persisted to localStorage so it survives refresh
  const [darkMode, setDarkMode] = useState(getInitialDarkMode);

  // conversation history — array of {role, content} objects
  const [messages, setMessages] = useState([]);

  // documents indexed in the backend
  const [documents, setDocuments] = useState([]);

  // active filters from sidebar
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedYear, setSelectedYear]       = useState(null);

  // loading state while waiting for API response
  const [loading, setLoading] = useState(false);

  // toggle dark mode class on <html> element
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", darkMode);
    }

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("darkMode", String(darkMode));
      } catch {
        // Ignore storage failures and keep the UI responsive.
      }
    }
  }, [darkMode]);

  return (
    // outer wrapper applies dark mode background
    <div className="flex h-screen bg-cream dark:bg-navy font-sans">
      <Sidebar
        documents={documents}
        setDocuments={setDocuments}
        selectedCompany={selectedCompany}
        setSelectedCompany={setSelectedCompany}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />
      <div className="flex flex-col flex-1 overflow-hidden">
        <ChatArea messages={messages} loading={loading} />
        <InputBar
          messages={messages}
          setMessages={setMessages}
          selectedCompany={selectedCompany}
          selectedYear={selectedYear}
          setLoading={setLoading}
          loading={loading}
        />
      </div>
    </div>
  );
}
