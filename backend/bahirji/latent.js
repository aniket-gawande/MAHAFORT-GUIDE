const { Matrix, EigenvalueDecomposition } = require("ml-matrix");
// Truncated latent semantic indexing over project term co-occurrence.
// Bound the vocabulary and latent rank so rebuilding needs no external service.
function build(documents, postings) {
  const vocab = [...postings]
    .filter(([, p]) => p.size >= 2)
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 96);
  if (vocab.length < 3) return () => new Map();
  const ids = new Map(vocab.map(([t], i) => [t, i]));
  const idf = vocab.map(([, p]) => Math.log(1 + documents.size / p.size));
  const terms = (v) =>
    [...v]
      .filter(([t]) => ids.has(t))
      .map(([t, n]) => [ids.get(t), Math.log1p(n) * idf[ids.get(t)]]);
  const gram = Matrix.zeros(ids.size, ids.size);
  for (const d of documents.values()) {
    const row = terms(d.v);
    for (const [i, x] of row)
      for (const [j, y] of row) gram.set(i, j, gram.get(i, j) + x * y);
  }
  const eig = new EigenvalueDecomposition(gram, { assumeSymmetric: true }),
    u = eig.eigenvectorMatrix;
  const axes = eig.realEigenvalues
    .map((v, i) => [v, i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, 20)
    .map((x) => x[1]);
  function embed(v) {
    const row = terms(v),
      a = axes.map((k) => row.reduce((s, [i, x]) => s + x * u.get(i, k), 0));
    const norm = Math.hypot(...a) || 1;
    return a.map((x) => x / norm);
  }
  const buckets = new Map(),
    vecs = new Map();
  const keys = (a) =>
    a
      .map((x, i) => [Math.abs(x), i * 2 + Number(x < 0)])
      .sort((x, y) => y[0] - x[0])
      .slice(0, 2)
      .map((x) => x[1]);
  for (const [k, d] of documents) {
    const a = embed(d.v);
    vecs.set(k, a);
    for (const b of keys(a)) {
      if (!buckets.has(b)) buckets.set(b, new Set());
      buckets.get(b).add(k);
    }
  }
  return (v) => {
    const a = embed(v),
      out = new Map();
    if (!a.some(Boolean)) return out;
    for (const b of keys(a))
      for (const k of buckets.get(b) || []) {
        const similarity = a.reduce((s, x, i) => s + x * vecs.get(k)[i], 0);
        if (similarity > 0.55) out.set(k, similarity);
      }
    return out;
  };
}
module.exports = { build };
