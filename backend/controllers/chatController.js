const { answer } = require("../bahirji/service");
async function getChatResponse(req, res) {
  const rows = req.body?.messages;
  if (
    !Array.isArray(rows) ||
    typeof rows.at(-1)?.text !== "string" ||
    rows.at(-1).text.length > 1000
  )
    return res.sendStatus(400);
  let text = "";
  const quickReplies = [];
  try {
    await answer({
      question: rows.at(-1).text,
      recent: rows.slice(-5, -1).filter((x) => typeof x?.text === "string"),
      send: (o) => {
        if (o.type === "text") text += o.text;
        if (o.type === "action") text += " " + o.url;
        if (o.type === "sources")
          quickReplies.push(
            ...o.sources.slice(0, 2).map((s) => "Tell me about " + s.title),
          );
      },
    });
    return res.json({ text, quickReplies });
  } catch {
    return res.sendStatus(503);
  }
}
module.exports = { getChatResponse };
