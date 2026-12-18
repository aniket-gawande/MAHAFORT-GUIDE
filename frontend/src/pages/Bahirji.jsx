import React, { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import "./Sentinel.css";
import "./Bahirji.css";
const api =
  (process.env.REACT_APP_API_URL || "http://localhost:5000/api") + "/bahirji";
export default function Bahirji() {
  const { token, user } = useContext(AuthContext);
  return <Workspace key={token || "guest"} token={user && token} />;
}
function Workspace({ token }) {
  const [mem, setMem] = useState({
      threads: [],
      enabled: false,
      preference: "",
    }),
    [messages, show] = useState([]),
    [id, select] = useState(null),
    [q, setQ] = useState(""),
    [filter, search] = useState(""),
    [busy, setBusy] = useState(false),
    [note, status] = useState(""),
    [pref, setPref] = useState("");
  const controller = useRef(null);
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: "Bearer " + token } : {}),
  };
  async function memory(method = "GET", suffix = "", body) {
    try {
      const r = await fetch(api + "/memory" + suffix, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) throw Error();
      const m = await r.json();
      setMem(m);
      setPref(m.preference);
    } catch {
      status("Account memory unavailable.");
    }
  }
  useEffect(() => {
    if (token) memory();
    return () => controller.current?.abort();
  }, [token]); // account switch remounts the workspace
  function open(t) {
    if (busy) return;
    select(t?.id || null);
    show(t?.messages || []);
    setQ("");
    status("");
  }
  async function ask(question) {
    if (busy || !question.trim()) return;
    const previous = messages
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 1000) }));
    const ac = new AbortController();
    controller.current = ac;
    setBusy(true);
    status("Checking your question…");
    setQ("");
    const base = [...messages, { role: "user", text: question }];
    let reply = { role: "assistant", text: "", sources: [], actions: [] };
    show([...base, reply]);
    try {
      const r = await fetch(api + "/ask", {
        method: "POST",
        headers,
        body: JSON.stringify({ question, threadId: id, recent: previous }),
        signal: ac.signal,
      });
      if (!r.ok) throw Error("Request failed (" + r.status + ")");
      const reader = r.body.getReader(),
        decoder = new TextDecoder();
      let rest = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        rest += decoder.decode(value, { stream: true });
        const lines = rest.split("\n");
        rest = lines.pop();
        for (const line of lines) {
          const e = JSON.parse(line);
          if (e.type === "progress") status(e.text);
          if (e.type === "text") {
            status("");
            reply = { ...reply, text: reply.text + e.text };
          }
          if (e.type === "sources") reply = { ...reply, sources: e.sources };
          if (e.type === "action")
            reply = { ...reply, actions: [...reply.actions, e] };
          if (e.type === "error") throw Error(e.text);
          if (e.type === "done") {
            select(e.id);
            if (e.id) await memory();
          }
          show([...base, reply]);
        }
      }
    } catch (e) {
      status(ac.signal.aborted ? "Generation stopped." : e.message);
      setQ(question);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sentinel bahirji-workspace">
      <Navbar />
      <main>
        <header>
          <small>MAHAFORT GUIDE</small>
          <h1>Bahirji AI 2.0</h1>
          <p>Explore fort records, plan a trek or revisit an assessment.</p>
        </header>
        <section className="bahirji-sidebar">
          <details open>
            <summary>
              My Bahirji · {mem.threads.length} saved conversations
            </summary>
            {token ? (
              <>
                <p>
                  Saved questions:{" "}
                  {mem.threads.reduce(
                    (n, t) =>
                      n + t.messages.filter((m) => m.role === "user").length,
                    0,
                  )}
                  . Up to 20 conversations with 24 recent messages each.
                </p>
                <label className="kit">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={mem.enabled}
                    onChange={(e) =>
                      memory("PUT", "", {
                        enabled: e.target.checked,
                        preference: pref,
                      })
                    }
                  />
                  Remember conversations and use my preference
                </label>
                <label>
                  My planning preference
                  <input
                    maxLength={300}
                    value={pref}
                    onChange={(e) => setPref(e.target.value)}
                  />
                </label>
                <button
                  onClick={() =>
                    memory("PUT", "", {
                      enabled: mem.enabled,
                      preference: pref,
                    })
                  }
                >
                  Save preference
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Delete all Bahirji conversations and preferences?",
                      )
                    ) {
                      memory("DELETE");
                      open(null);
                    }
                  }}
                >
                  Erase account memory
                </button>
                <label>
                  Find conversation
                  <input
                    value={filter}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                {mem.threads
                  .filter((t) =>
                    t.title.toLowerCase().includes(filter.toLowerCase()),
                  )
                  .map((t) => (
                    <div key={t.id}>
                      <button disabled={busy} onClick={() => open(t)}>
                        {t.title}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => {
                          const title = window.prompt("New title", t.title);
                          if (title) memory("PATCH", "/" + t.id, { title });
                        }}
                      >
                        Rename
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Delete this conversation?")) {
                            memory("DELETE", "/" + t.id);
                            if (id === t.id) open(null);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
              </>
            ) : (
              <Link to="/login">
                Sign in for private history and preferences
              </Link>
            )}
          </details>
        </section>
        <section>
          <button disabled={busy} onClick={() => open(null)}>
            New conversation
          </button>
          {!messages.length &&
            [
              "Tell me about Sinhagad history",
              "Compare Raigad and Sinhagad",
              "Explain my previous assessment",
              "How do offline packs work?",
            ].map((s) => (
              <button key={s} onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          {messages.map((m, i) => (
            <article key={i}>
              <small>{m.role === "user" ? "YOU" : "BAHIRJI"}</small>
              <p className="bahirji-text">
                {m.text
                  .split(/(\*\*[^*]+\*\*)/g)
                  .map((part, j) =>
                    part.startsWith("**") ? (
                      <strong key={j}>{part.slice(2, -2)}</strong>
                    ) : (
                      part
                    ),
                  )}
              </p>
              {m.sources?.length > 0 && (
                <details>
                  <summary>Project sources ({m.sources.length})</summary>
                  {m.sources.map((s, j) => (
                    <p key={s.key}>
                      <Link to={s.url}>
                        [{j + 1}] {s.title} · {s.category}
                      </Link>
                      <br />
                      {s.text}
                    </p>
                  ))}
                </details>
              )}
              {m.actions?.map((a) => (
                <Link key={a.url} className="action" to={a.url}>
                  {a.title}
                </Link>
              ))}
              {m.role === "assistant" && m.text && (
                <button
                  onClick={() =>
                    navigator.clipboard
                      .writeText(m.text)
                      .catch(() =>
                        status("Copy unavailable. Select the answer to copy."),
                      )
                  }
                >
                  Copy
                </button>
              )}
            </article>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(q);
            }}
          >
            <label>
              Your question
              <input
                maxLength={1000}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <button disabled={busy || !q.trim()}>Ask Bahirji</button>
            {busy && (
              <button type="button" onClick={() => controller.current?.abort()}>
                Stop
              </button>
            )}
          </form>
          <p role="status">{note}</p>
        </section>
      </main>
    </div>
  );
}
