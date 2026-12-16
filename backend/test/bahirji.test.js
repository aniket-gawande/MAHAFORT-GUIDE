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
