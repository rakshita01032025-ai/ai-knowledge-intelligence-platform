// Serialize a JS number[] into pgvector literal format: '[0.1,0.2,...]'
function toVectorLiteral(arr) {
  return '[' + arr.map((x) => (Number.isFinite(x) ? x.toFixed(6) : '0')).join(',') + ']';
}
module.exports = { toVectorLiteral };
