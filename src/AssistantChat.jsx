import React, { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Drawer } from "./ui/overlay";
import { request } from "./api";

// Section 15: the customer chatbot. Answers from the customer's own records and the product catalogue with its
// sources, refuses advice and changes, and hands off to a person. Runs on the mock language model until the insurer
// approves a model (D15); when the model is unavailable it points to the manual channels.
export default function AssistantChat({ session }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [log, setLog] = useState([
    {
      from: "assistant",
      text: "Hello! Ask me about your policies, premiums, claims or our products.",
    },
  ]);
  const end = useRef(null);

  const send = async (e) => {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText("");
    setLog((l) => [...l, { from: "you", text: message }]);
    setBusy(true);
    try {
      const r = await request(session, "/portal/assistant/chat", {
        method: "POST",
        body: { message },
      });
      setLog((l) => [
        ...l,
        {
          from: "assistant",
          text: r.data.answer,
          sources: r.data.sources,
          handedOff: r.data.handedOff,
        },
      ]);
    } catch (err) {
      setLog((l) => [
        ...l,
        {
          from: "assistant",
          text:
            "Sorry, I could not answer that just now (" + err.message + ").",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [log, open]);

  return (
    <>
      <button
        type="button"
        className="chat-launch"
        onClick={() => setOpen(true)}
        aria-label="Ask the assistant"
        title="Ask the assistant"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <MessageCircle size={19} />
      </button>
      {open && (
        <Drawer
          title="nsurely assistant"
          className="portal-assistant"
          closeLabel="Close assistant"
          onClose={() => setOpen(false)}
          footer={
            <form onSubmit={send}>
              <input
                className="input"
                aria-label="Your question"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your question"
              />
              <button
                className="btn primary"
                type="submit"
                disabled={busy || !text.trim()}
              >
                {busy ? "Sending…" : "Send"}
              </button>
            </form>
          }
        >
          <div role="log" aria-live="polite">
            {log.map((m, i) => (
              <div key={i} className={"chat-entry " + m.from}>
                <div>{m.text}</div>
                {m.sources?.length > 0 && (
                  <small>Sources: {m.sources.join(", ")}</small>
                )}
                {m.handedOff && <small>A person will contact you.</small>}
              </div>
            ))}
            <div ref={end} />
          </div>
        </Drawer>
      )}
    </>
  );
}
