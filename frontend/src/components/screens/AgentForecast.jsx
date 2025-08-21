import { useState, useRef, useEffect } from "react";
import {
  FiSend,
  FiUser,
  FiActivity,
  FiLoader,
  FiAlertCircle,
  FiBookOpen,
} from "react-icons/fi";

export default function AgentForecast() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const runAgent = async () => {
    if (!prompt.trim()) return;

    const userMessage = {
      role: "user",
      content: prompt,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setPrompt("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("http://localhost:8000/api/agent/forecast/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();

      const agentResponse = {
        role: "agent",
        content:
          data.narrative ||
          data.response ||
          data.error ||
          "I couldn't generate a response.",
        timestamp: new Date(),
        trace: data.reasoning_trace || "",
        sources: data.sources || [],
      };

      setMessages((prev) => [...prev, agentResponse]);
    } catch (err) {
      console.error("Agent error:", err);
      setError("Failed to get agent response. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      runAgent();
    }
  };

  return (
    <div className="flex flex-col h-screen w-full text-gray-700 overflow-hidden min-w-0">
      {/* Header */}
      <header className="flex-shrink-0 px-6 py-4 shadow-sm bg-white border-b border-gray-200">
        <div className="flex items-center gap-3">
          <span className="bg-blue-100 p-2 rounded-full">
            <FiActivity className="text-blue-600 text-2xl" />
          </span>
          <div>
            <h1 className="screen-heading text-black">
              Agentic Forecast Assistant
            </h1>
            <p className="text-base text-gray-600">
              Ask anything about pharma forecasting
            </p>
          </div>
        </div>
      </header>

      {/* Merged Chat Area and Input Box */}
      <div className="flex-1 flex flex-col bg-gray-50 min-h-0 min-w-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0 min-w-0">
          <div className="w-full">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-gray-400 h-full py-20">
                <FiActivity className="text-5xl mb-3" />
                <p className="text-base text-center">
                  Start a conversation with the forecast assistant
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[75%] p-4 rounded-xl shadow-sm whitespace-pre-wrap break-words
                      ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white rounded-br-none"
                          : "bg-white text-gray-800 rounded-bl-none border border-gray-200"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {msg.role === "user" ? <FiUser /> : <FiActivity />}
                        <span className="font-semibold text-sm">
                          {msg.role === "user" ? "You" : "Forecast Agent"}
                        </span>
                        <span className={`text-xs ml-2 ${
                          msg.role === "user" ? "text-blue-100" : "text-gray-500"
                        }`}>
                          {msg.timestamp.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="text-sm">{msg.content}</div>

                      {/* Agent Trace */}
                      {msg.role === "agent" && msg.trace && (
                        <details className="mt-3 text-xs text-gray-500">
                          <summary className="cursor-pointer text-blue-500">
                            View Reasoning Trace
                          </summary>
                          <pre className="mt-1 whitespace-pre-wrap break-words bg-gray-50 p-2 border border-gray-200 rounded-md max-h-60 overflow-y-auto">
                            {msg.trace}
                          </pre>
                        </details>
                      )}

                      {/* Sources */}
                      {msg.role === "agent" &&
                        msg.sources &&
                        msg.sources.length > 0 && (
                          <div className="mt-2 text-xs text-gray-600">
                            <FiBookOpen className="inline-block mr-1" />
                            Sources:
                            <ul className="list-disc list-inside ml-4 mt-1">
                              {msg.sources.map((src, idx) => (
                                <li key={idx}>{src}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex-shrink-0 px-4 pb-2">
            <div className="w-full">
              <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm flex items-center gap-2 shadow">
                <FiAlertCircle className="text-xl" />
                {error}
              </div>
            </div>
          </div>
        )}

        {/* Input Box */}
        <div className="flex-shrink-0 p-4 bg-white border-t border-gray-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAgent();
            }}
            className="relative"
          >
              <textarea
                ref={inputRef}
                className="w-full border border-gray-300 rounded-xl p-4 pr-14 bg-white shadow-sm focus:ring-2 focus:ring-blue-400 focus:outline-none
                resize-none min-h-[50px] max-h-[120px] text-sm"
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your pharma forecast question..."
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !prompt.trim()}
                className={`absolute bottom-3 right-3 p-2 rounded-full shadow-lg text-white transition 
                  ${
                    loading
                      ? "bg-gray-300 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
              >
                {loading ? <FiLoader className="animate-spin" /> : <FiSend />}
              </button>
              <p className="text-xs text-gray-500 mt-1 select-none">
                <span className="font-semibold">Shift+Enter</span> for newline,&nbsp;
                <span className="font-semibold">Enter</span> to send
              </p>
            </form>
        </div>
      </div>
    </div>
  );
}
