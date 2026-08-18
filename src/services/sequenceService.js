// Average residue masses (Da); water added once for the peptide.
const RESIDUE_MASS = {
  A: 71.0788, R: 156.1875, N: 114.1038, D: 115.0886, C: 103.1388,
  E: 129.1155, Q: 128.1307, G: 57.0519, H: 137.1411, I: 113.1594,
  L: 113.1594, K: 128.1741, M: 131.1926, F: 147.1766, P: 97.1167,
  S: 87.0782, T: 101.1051, W: 186.2132, Y: 163.1760, V: 99.1326
};
const WATER_MASS = 18.01528;
const VALID = new Set(Object.keys(RESIDUE_MASS));

function analyze(rawSequence) {
  const sequence = String(rawSequence).toUpperCase().replace(/\s/g, '');
  const invalidCharacters = [...new Set([...sequence].filter((c) => !VALID.has(c)))];
  const valid = invalidCharacters.length === 0 && sequence.length > 0;

  const frequencies = {};
  let mass = 0;
  for (const c of sequence) {
    frequencies[c] = (frequencies[c] || 0) + 1;
    if (VALID.has(c)) mass += RESIDUE_MASS[c];
  }
  const molecularWeightDa = sequence.length ? Number((mass + WATER_MASS).toFixed(2)) : 0;

  return {
    length: sequence.length,
    valid,
    invalidCharacters,
    aminoAcidFrequencies: frequencies,
    approximateMolecularWeightDa: molecularWeightDa
  };
}

module.exports = { analyze };
