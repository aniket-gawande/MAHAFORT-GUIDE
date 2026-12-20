import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { normalizeLang } from "../i18n";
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
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [mem, setMem] = useState({
      threads: [],
      enabled: false,
      preference: "",
    }),
    [messages, show] = useState([]),
    [id, select] = useState(null),
    [q, setQ] = useState(initialQuery),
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
        body: JSON.stringify({
          question,
          threadId: id,
          recent: previous,
          language: normalizeLang(i18n.resolvedLanguage || i18n.language),
        }),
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
          <p>{t('bahirji.subtitle')}</p>
        </header>
        <section className="bahirji-sidebar">
          <details open>
            <summary>
              {t('bahirji.savedConversations', { count: mem.threads.length })}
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
                  {t('bahirji.rememberLabel')}
                </label>
                <label>
                  {t('bahirji.preferenceLabel')}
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
                  {t('bahirji.savePreference')}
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
                  {t('bahirji.eraseMemory')}
                </button>
                <label>
                  {t('bahirji.findConversation')}
                  <input
                    value={filter}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                {mem.threads
                  .filter((thread) =>
                    thread.title.toLowerCase().includes(filter.toLowerCase()),
                  )
                  .map((thread) => (
                    <div key={thread.id}>
                      <button disabled={busy} onClick={() => open(thread)}>
                        {thread.title}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => {
                          const title = window.prompt("New title", thread.title);
                          if (title) memory("PATCH", "/" + thread.id, { title });
                        }}
                      >
                        {t('bahirji.rename')}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Delete this conversation?")) {
                            memory("DELETE", "/" + thread.id);
                            if (id === thread.id) open(null);
                          }
                        }}
                      >
                        {t('bahirji.delete')}
                      </button>
                    </div>
                  ))}
              </>
            ) : (
              <Link to="/login">
                {t('bahirji.signInHint')}
              </Link>
            )}
          </details>
        </section>
        <section>
          <button disabled={busy} onClick={() => open(null)}>
            {t('bahirji.newConversation')}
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
              <small>{m.role === "user" ? t('bahirji.you') : "BAHIRJI"}</small>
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
