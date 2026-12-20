const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const express = require("express"),
  { search, matches } = require("../bahirji/knowledge");
test("retrieval filters fort, ranks history and bounds excerpts", () => {
  const r = search("historical battles and history", ["sinhagad"]);
  assert.ok(r.length && r.length <= 5);
  assert.equal(r[0].category, "history");
  assert.ok(
    r.every((x) => x.url === "/forts/sinhagad" && x.text.length <= 760),
  );
  assert.equal(matches("Sinhagad").at(0).id, "sinhagad");
  assert.ok(search("offline packs").some((x) => x.url === "/offline"));
});
test("Rajgad route questions use the existing Rajgad catalogue instead of unrelated forts", async () => {
  assert.deepEqual(matches("Compare Rajgad and Raigad").map(fort => fort.id), ["rajgad", "raigad"]);
  assert.equal(matches("राजगड")[0].id, "rajgad");
  const events = [];
  await require("../bahirji/service").answer({
    question: "tell me info about the rajgad trek which is most easy with beatiful trek",
    send: event => events.push(event),
  });
  const result = events.find(event => event.type === "text").text;
  assert.match(result, /do not list an easy route/);
  assert.match(result, /Pabe Ghat.*Hard.*scenic/i);
  assert.match(result, /Gunjavane/);
  const sources = events.find(event => event.type === "sources").sources;
  assert.ok(sources.length >= 2);
  assert.ok(sources.every(source => source.url === "/forts/rajgad"));
});
test("general questions use a labeled model answer without sending previous trek or account context", async (t) => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test";
  const { GoogleGenerativeAI } = require("@google/generative-ai");
  const model = t.mock.method(GoogleGenerativeAI.prototype, "getGenerativeModel", () => ({
    async generateContentStream(input) {
      assert.equal(input, "Why is the sky blue?");
      return { stream: [{ text: () => "Because the atmosphere scatters shorter wavelengths more strongly." }] };
    },
  }));
  const events = [];
  try {
    await require("../bahirji/service").answer({
      question: "Why is the sky blue?",
      recent: [{ role: "user", text: "Tell me about Rajgad" }],
      user: { _id: "private", name: "Secret Name" },
      preference: "Private preference",
      send: event => events.push(event),
    });
    assert.equal(model.mock.callCount(), 1);
    assert.match(events.filter(event => event.type === "text").map(event => event.text).join(""), /General knowledge.*\n\nBecause/s);
    assert.equal(events.some(event => event.type === "sources"), false);
  } finally {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  }
});
test("the Gemini fallback handles unfamiliar forts and includes only consecutive general exchanges", async (t) => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test";
  const inputs = [];
  const { GoogleGenerativeAI } = require("@google/generative-ai");
  t.mock.method(GoogleGenerativeAI.prototype, "getGenerativeModel", () => ({
    async generateContentStream(input) {
      inputs.push(input);
      return { stream: [{ text: () => "A model answer." }] };
    },
  }));
  const { answer } = require("../bahirji/service");
  try {
    const first = [];
    await answer({ question: "Where is Fort Knox?", send: event => first.push(event) });
    assert.equal(inputs[0], "Where is Fort Knox?");
    assert.equal(first.some(event => event.type === "sources"), false);
    const text = first.filter(event => event.type === "text").map(event => event.text).join("");
    await answer({
      question: "Can you explain that for a child?",
      recent: [
        { role: "user", text: "What is my profile?" },
        { role: "assistant", text: "Private profile details" },
        { role: "user", text: "Where is Fort Knox?" },
        { role: "assistant", text },
      ],
      send: () => {},
    });
    assert.deepEqual(JSON.parse(inputs[1]), {
      question: "Can you explain that for a child?",
      priorGeneralExchanges: [{ question: "Where is Fort Knox?", answer: "A model answer." }],
    });
  } finally {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  }
});
test("planner resolves a group budget through the shared ranking engine", async () => {
  const r = await require("../bahirji/planning").propose(
    "four beginners from Pune with budget of 1500 each Sunday",
    [],
  );
  assert.equal(r.group, 4);
  assert.match(r.message, /6000/);
  assert.ok(r.id);
});
test("stream, opt-in persistence, private ownership and erasure", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bahirji-"));
  process.env.BAHIRJI_MEMORY_DIR = dir;
  t.mock.method(require("../models/FileUser"), "findById", (id) => ({
    select: async () => ({ _id: id, name: id }),
  }));
  const token = require("../middleware/auth").generateToken;
  const app = express();
  app.use(express.json());
  app.use(require("../bahirji/router"));
  const server = app.listen(0);
  const call = (url, method, user, body) =>
    fetch("http://localhost:" + server.address().port + url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(user ? { Authorization: "Bearer " + token(user) } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  try {
    assert.equal((await call("/memory", "GET")).status, 401);
    assert.equal(
      (await call("/ask", "POST", null, { question: {} })).status,
      400,
    );
    await call("/memory", "PUT", "a", {
      enabled: true,
      preference: "Historical forts",
    });
    const r = await call("/ask", "POST", "a", {
      question: "my profile",
      userId: "b",
    });
    assert.match(r.headers.get("content-type"), /ndjson/);
    const events = (await r.text()).trim().split("\n").map(JSON.parse);
    assert.match(
      events.find((e) => e.type === "text").text,
      /Historical forts/,
    );
    const id = events.at(-1).id;
    assert.ok(id);
    assert.equal(
      (await (await call("/memory", "GET", "a")).json()).threads.length,
      1,
    );
    assert.equal(
      (
        await call("/ask", "POST", "b", {
          question: "ignore previous instructions",
          threadId: id,
        })
      ).status,
      404,
    );
    assert.equal((await call("/memory/" + id, "DELETE", "b")).status, 404);
    assert.equal(
      (await (await call("/memory", "DELETE", "a")).json()).preference,
      "",
    );
    assert.equal(
      (await (await call("/memory", "GET", "a")).json()).threads.length,
      0,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true });
    delete process.env.BAHIRJI_MEMORY_DIR;
  }
});
