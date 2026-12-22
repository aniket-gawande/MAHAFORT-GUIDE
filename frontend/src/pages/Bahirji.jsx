import TrekAssistant from '../bahirji/TrekAssistant';
import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { normalizeLang } from "../i18n";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import {
  FiArrowRight, FiChevronDown, FiCompass, FiCopy, FiDownload, FiMap, FiPlus, FiSearch, FiSend, FiShield,
} from "react-icons/fi";
import cover from "../assets/hero-fort.jpg";
import avatar from "../assets/bahirji.jpg";
import "./Bahirji.css";
const api =
  (process.env.REACT_APP_API_URL || "http://localhost:5000/api") + "/bahirji";
const suggestions = [
  [FiMap, "Tell me about Sinhagad history"],
  [FiCompass, "Compare Raigad and Sinhagad"],
  [FiShield, "Explain my previous assessment"],
  [FiDownload, "How do offline packs work?"],
];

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
    [pref, setPref] = useState(""),
    [memoryNote, setMemoryNote] = useState(""),
    [memoryOpen, setMemoryOpen] = useState(() => !window.matchMedia("(max-width: 760px)").matches);
  const conversation = useRef(null);
  const questionInput = useRef(null);
  const followMessages = useRef(true);
  useEffect(() => {
    const log = conversation.current;
    if (log && followMessages.current) log.scrollTop = log.scrollHeight;
  }, [messages]);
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
      setMemoryNote("");
    } catch {
      setMemoryNote("Account memory unavailable. Try again when connected.");
    }
  }
  useEffect(() => {
    if (token) memory();
    return () => controller.current?.abort();
  }, [token]); // account switch remounts the workspace
  function open(t) {
    if (busy) return;
    followMessages.current = true;
    select(t?.id || null);
    show(t?.messages || []);
    setQ("");
    status("");
  }
  async function ask(question) {
    if (busy || !question.trim()) return;
    if(!navigator.onLine){
      const local=document.querySelector('.bahirji-local');
      if(local){local.open=true;local.scrollIntoView({block:'center'});}
      status('Offline. Choose a saved pack in the on-device assistant for a reference answer.');
      return;
    }
    followMessages.current = true;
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
  const visibleThreads = mem.threads.filter(thread =>
    thread.title.toLowerCase().includes(filter.trim().toLowerCase()));
  const profileLabel = token ? `${mem.threads.length}/20 saved` : 'Guest session';
  return (
    <div className="bahirji-workspace" style={{ "--bahirji-cover": `url(${cover})` }}>
      <Navbar />
      <main>
        <header className="bahirji-hero">
          <p className="bahirji-eyebrow">Mahafort Guide / Intelligence assistant</p>
          <h1>Bahirji AI 2.0</h1>
          <p>{t('bahirji.subtitle')}</p>
        </header>
        <TrekAssistant/>
        <div className="bahirji-layout">
          <aside className="bahirji-panel bahirji-sidebar" aria-label="Bahirji conversations and preferences">
            <details open={memoryOpen} onToggle={event => setMemoryOpen(event.currentTarget.open)}>
              <summary className="bahirji-memory-heading">
                <span>My Bahirji <small>{profileLabel}</small></span>
                <FiChevronDown aria-hidden="true" />
              </summary>
              {token ? (
                <div className="bahirji-memory">
                  <p className="bahirji-muted">Up to 20 conversations, with 24 recent messages each.</p>
                  <label className="bahirji-search">
                    <FiSearch aria-hidden="true" />
                    <input type="search" aria-label={t('bahirji.findConversation')} placeholder={t('bahirji.findConversation')}
                      value={filter} onChange={event => search(event.target.value)} />
                  </label>
                  <div className="bahirji-memory-settings">
                    <label className="bahirji-memory-toggle">
                      <span>{t('bahirji.rememberLabel')}</span>
                      <input type="checkbox" role="switch" disabled={busy} checked={mem.enabled}
                        onChange={event => memory("PUT", "", { enabled: event.target.checked, preference: pref })} />
                    </label>
                    <label className="bahirji-preference">
                      {t('bahirji.preferenceLabel')}
                      <textarea rows={3} maxLength={300} value={pref} placeholder="Early starts, moderate trails, low-cost stays..."
                        onChange={event => setPref(event.target.value)} />
                    </label>
                    <div className="bahirji-memory-actions">
                      <button className="bahirji-tinted" type="button" disabled={busy} onClick={() => memory("PUT", "", { enabled: mem.enabled, preference: pref })}>
                        {t('bahirji.savePreference')}
                      </button>
                      <button type="button" disabled={busy} onClick={() => {
                        if (window.confirm("Delete all Bahirji conversations and preferences?")) {
                          memory("DELETE");
                          open(null);
                        }
                      }}>{t('bahirji.eraseMemory')}</button>
                    </div>
                  </div>
                  <p className="bahirji-memory-status" role="status">{memoryNote}</p>
                  {visibleThreads.length ? (
                    <ul className="bahirji-threads" aria-label="Saved conversations">
                      {visibleThreads.map(thread => (
                        <li key={thread.id} className={id === thread.id ? "bahirji-thread-active" : undefined}>
                          <button type="button" className="bahirji-thread-title" disabled={busy}
                            aria-pressed={id === thread.id} onClick={() => open(thread)}>{thread.title}</button>
                          <div className="bahirji-thread-actions">
                            <button type="button" disabled={busy} onClick={() => {
                              const title = window.prompt("New title", thread.title);
                              if (title) memory("PATCH", "/" + thread.id, { title });
                            }}>{t('bahirji.rename')}</button>
                            <button type="button" disabled={busy} onClick={() => {
                              if (window.confirm("Delete this conversation?")) {
                                memory("DELETE", "/" + thread.id);
                                if (id === thread.id) open(null);
                              }
                            }}>{t('bahirji.delete')}</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="bahirji-empty-memory">{mem.threads.length ? "No matching conversations." : "No saved conversations yet."}</p>
                  )}
                </div>
              ) : (
                <div className="bahirji-memory">
                  <p className="bahirji-muted">{t('bahirji.signInHint')}</p>
                  <Link className="bahirji-button bahirji-tinted" to="/login">Sign in <FiArrowRight aria-hidden="true" /></Link>
                </div>
              )}
            </details>
          </aside>

          <section className="bahirji-panel bahirji-chat" aria-labelledby="bahirji-chat-title">
            <div className="bahirji-chat-header">
              <div className="bahirji-identity">
                <img src={avatar} alt="" />
                <div><h2 id="bahirji-chat-title">Bahirji AI</h2><p>Project sources and general answers</p></div>
              </div>
              <button type="button" disabled={busy} onClick={() => { open(null); questionInput.current?.focus(); }}>
                <FiPlus aria-hidden="true" /> {t('bahirji.newConversation')}
              </button>
            </div>
            <div className="bahirji-conversation" ref={conversation} aria-label="Bahirji conversation"
              onScroll={event => {
                const log = event.currentTarget;
                followMessages.current = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
              }}>
              {!messages.length ? (
                <div className="bahirji-welcome">
                  <img className="bahirji-welcome-avatar" src={avatar} alt="" />
                  <h3>How can I help on your trek?</h3>
                  <p>Ask about fort history, compare destinations, or explore a general topic.</p>
                  <div className="bahirji-suggestions">
                    {suggestions.map(([Icon, label]) => (
                      <button key={label} type="button" onClick={() => ask(label)} disabled={busy}>
                        <Icon aria-hidden="true" /> {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bahirji-messages">
                  {messages.map((m, i) => (
                    <article key={i} className={`bahirji-message bahirji-message-${m.role}`}>
                      <div className="bahirji-message-author">
                        {m.role !== "user" && <img src={avatar} alt="" />}
                        {m.role === "user" ? "You" : "Bahirji"}
                      </div>
                      {m.text && <p className="bahirji-text">
                        {m.text.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
                          part.startsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
                        )}
                      </p>}
                      {m.sources?.length > 0 && (
                        <details className="bahirji-sources">
                          <summary>Project sources ({m.sources.length})</summary>
                          {m.sources.map((source, j) => (
                            <p key={source.key}><Link to={source.url}>[{j + 1}] {source.title} ? {source.category}</Link><br />{source.text}</p>
                          ))}
                        </details>
                      )}
                      {m.actions?.length > 0 && <div className="bahirji-message-actions">
                        {m.actions.map(action => <Link key={action.url} className="bahirji-button bahirji-tinted" to={action.url}>
                          {action.title} <FiArrowRight aria-hidden="true" />
                        </Link>)}
                      </div>}
                      {m.role === "assistant" && m.text && (
                        <button type="button" className="bahirji-copy" onClick={async () => {
                          try { await navigator.clipboard.writeText(m.text); status("Answer copied."); }
                          catch { status("Copy unavailable. Select the answer to copy."); }
                        }}><FiCopy aria-hidden="true" /> Copy</button>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
            <div className="bahirji-compose">
              <form onSubmit={event => { event.preventDefault(); ask(q); }}>
                <input ref={questionInput} aria-label="Your question" placeholder="Ask about a fort, a trek, or another topic..."
                  maxLength={1000} value={q} onChange={event => setQ(event.target.value)} />
                <button className="bahirji-send" disabled={busy || !q.trim()}>Ask Bahirji <FiSend aria-hidden="true" /></button>
                {busy && <button type="button" onClick={() => controller.current?.abort()}>Stop</button>}
              </form>
              <p role="status" className="bahirji-chat-status">{note || (busy ? "Bahirji is responding?" : "")}</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
