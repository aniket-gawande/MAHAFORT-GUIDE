const express = require("express"),
  crypto = require("node:crypto");
const { answer, memory, save, field } = require("./service");
const { protect } = require("../middleware/auth");
const router = express.Router(),
  limits = new Map();
const stats = { requests: 0, failed: 0, totalMs: 0, firstMs: 0, firstCount: 0 };
router.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
router.get(
  "/analytics",
  require("../routes/safetyRoutes").requireSafetyAdmin,
  (_req, res) =>
    res.json({
      requests: stats.requests,
      failures: stats.failed,
      meanLatencyMs: stats.requests
        ? Math.round(stats.totalMs / stats.requests)
        : null,
      meanTimeToTextMs: stats.firstCount
        ? Math.round(stats.firstMs / stats.firstCount)
        : null,
      scope: "Current server process",
    }),
);
router.use("/memory", protect);
router.get("/memory", (req, res) => res.json(memory(req.user)));
router.put("/memory", (req, res) => {
  if (
    typeof req.body?.enabled !== "boolean" ||
    typeof req.body.preference !== "string" ||
    req.body.preference.length > 300
  )
    return res.sendStatus(400);
  const m = memory(req.user);
  m.enabled = req.body.enabled;
  m.preference = field(req.body.preference);
  save(req.user, m);
  res.json(m);
});
router.delete("/memory", (req, res) => {
  const m = memory(req.user);
  m.enabled = false;
  m.preference = "";
  m.threads = [];
  save(req.user, m);
  res.json(m);
});
router
  .route("/memory/:id")
  .all((req, res, next) => {
    const m = memory(req.user),
      t = m.threads.find((t) => t.id === req.params.id);
    if (!t) return res.sendStatus(404);
    req.thread = t;
    req.mem = m;
    next();
  })
  .patch((req, res) => {
    const title = field(req.body?.title);
    if (!title || title.length > 80) return res.sendStatus(400);
    req.thread.title = title;
    save(req.user, req.mem);
    res.json(req.mem);
  })
  .delete((req, res) => {
    req.mem.threads = req.mem.threads.filter((t) => t !== req.thread);
    save(req.user, req.mem);
    res.json(req.mem);
  });
function limit(req, res, next) {
  const now = Date.now();
  const key = req.user ? String(req.user._id) : req.ip;
  for (const [k, v] of limits) if (v.until < now) limits.delete(k);
  const quota = limits.get(key) || { until: now + 60000, n: 0 };
  limits.set(key, quota);
  if (++quota.n > 20) return res.sendStatus(429);
  next();
}
router.post(
  "/ask",
  (req, res, next) =>
    req.headers.authorization ? protect(req, res, next) : next(),
  limit,
  async (req, res) => {
    const now = Date.now();
    const { question, threadId, recent = [], language = "en" } = req.body || {};
    if (
      !field(question) ||
      question.length > 1000 ||
      !Array.isArray(recent) ||
      recent.length > 6 ||
      recent.some((m) => typeof m?.text !== "string" || m.text.length > 1200)
    )
      return res.sendStatus(400);
    const m = req.user && memory(req.user),
      thread = m?.threads?.find((t) => t.id === threadId);
    if (threadId && !thread) return res.sendStatus(404);
    const id = threadId || crypto.randomUUID(),
      abort = new AbortController();
    res.on("close", () => abort.abort());
    res.type("application/x-ndjson");
    res.flushHeaders();
    stats.requests++;
    let text = "",
      sources = [],
      actions = [];
    const send = (o) => {
      if (abort.signal.aborted) return;
      if (o.type === "text") {
        if (!text) {
          stats.firstMs += Date.now() - now;
          stats.firstCount++;
        }
        text += o.text;
      }
      if (o.type === "sources") sources = o.sources;
      if (o.type === "action") actions.push(o);
      res.write(JSON.stringify(o) + "\n");
    };
    try {
      await answer({
        question,
        recent: thread?.messages || recent,
        user: req.user,
        preference: m?.enabled ? m.preference : "",
        language: ["en", "mr", "hi"].includes(language) ? language : "en",
        send,
        signal: abort.signal,
      });
      if (abort.signal.aborted) return;
      let persisted = false;
      if (m?.enabled) {
        const latest = memory(req.user),
          t = latest.threads.find((t) => t.id === id);
        if (latest.enabled && (!threadId || t)) {
          const updated = {
            id,
            title: t?.title || question.slice(0, 65),
            messages: [
              ...(t?.messages || []),
              { role: "user", text: question },
              { role: "assistant", text, sources, actions },
            ].slice(-24),
          };
          latest.threads = [
            updated,
            ...latest.threads.filter((x) => x.id !== id),
          ].slice(0, 20);
          save(req.user, latest);
          persisted = true;
        }
      }
      send({ type: "done", id: persisted ? id : null });
    } catch {
      stats.failed++;
      send({ type: "error", text: "Request interrupted. Please retry." });
    } finally {
      stats.totalMs += Date.now() - now;
      res.end();
    }
  },
);
module.exports = router;

module.exports.limit = limit;
