/**
 * Seeds ~9,500 generated demo protein records plus embeddings.
 * Records are synthetic (clearly labeled in `source`) but built from real
 * protein family names, organisms, and biological function descriptions so
 * that text and vector search behave realistically. Deterministic via a
 * seeded PRNG so re-seeding produces identical data.
 */
const pool = require('../src/config/db');
const { localEmbed } = require('../src/services/embeddingService');
const { toVectorLiteral } = require('../src/utils/vector');

const TARGET = 9500;
const BATCH = 250;

// Seeded PRNG (mulberry32)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));

const FAMILIES = [
  ['Hemoglobin subunit', 'HB', 'Oxygen transport protein that binds and carries oxygen from the lungs to peripheral tissues'],
  ['Cytochrome c oxidase subunit', 'COX', 'Terminal enzyme of the mitochondrial electron transport chain catalyzing reduction of oxygen to water'],
  ['Heat shock protein', 'HSP', 'Molecular chaperone that assists protein folding and protects cells against thermal and oxidative stress'],
  ['DNA polymerase subunit', 'POL', 'Catalyzes template-directed DNA synthesis during replication and repair'],
  ['RNA polymerase subunit', 'RPB', 'Core subunit of the enzyme complex that transcribes DNA into RNA'],
  ['Ribosomal protein', 'RPL', 'Structural component of the ribosome required for mRNA translation'],
  ['Actin', 'ACT', 'Cytoskeletal protein involved in cell motility, structure, and intracellular transport'],
  ['Tubulin chain', 'TUB', 'Major constituent of microtubules involved in mitosis and intracellular trafficking'],
  ['Myosin heavy chain', 'MYH', 'Motor protein that converts ATP hydrolysis into mechanical force for muscle contraction'],
  ['Insulin-like growth factor', 'IGF', 'Hormone with growth-promoting activity mediating many effects of growth hormone'],
  ['Serine protease', 'PRSS', 'Enzyme that cleaves peptide bonds using an active-site serine, involved in digestion and signaling'],
  ['Lysozyme', 'LYZ', 'Bacteriolytic enzyme hydrolyzing peptidoglycan in bacterial cell walls, part of innate immunity'],
  ['Ubiquitin-conjugating enzyme', 'UBE', 'Catalyzes ubiquitin transfer to substrate proteins, targeting them for proteasomal degradation'],
  ['Superoxide dismutase', 'SOD', 'Antioxidant enzyme converting superoxide radicals into oxygen and hydrogen peroxide'],
  ['Catalase', 'CAT', 'Antioxidant enzyme decomposing hydrogen peroxide into water and oxygen'],
  ['Glyceraldehyde-3-phosphate dehydrogenase', 'GAPDH', 'Glycolytic enzyme catalyzing oxidative phosphorylation of glyceraldehyde-3-phosphate'],
  ['Pyruvate kinase', 'PKM', 'Glycolytic enzyme catalyzing the final ATP-generating step converting PEP to pyruvate'],
  ['ATP synthase subunit', 'ATP', 'Component of the rotary enzyme producing ATP from ADP using the proton gradient'],
  ['Collagen alpha chain', 'COL', 'Structural extracellular matrix protein providing tensile strength to connective tissue'],
  ['Keratin', 'KRT', 'Intermediate filament protein forming the structural framework of epithelial cells'],
  ['Albumin', 'ALB', 'Abundant plasma protein regulating osmotic pressure and transporting fatty acids and hormones'],
  ['Ferritin chain', 'FTH', 'Iron storage protein sequestering iron in a soluble non-toxic form'],
  ['Transferrin', 'TF', 'Iron-binding transport protein delivering iron to cells via receptor-mediated endocytosis'],
  ['Immunoglobulin heavy chain', 'IGH', 'Antibody component mediating antigen recognition and effector functions in adaptive immunity'],
  ['Interleukin', 'IL', 'Cytokine mediating communication between immune cells during inflammation and immune responses'],
  ['Tumor necrosis factor', 'TNF', 'Pro-inflammatory cytokine involved in systemic inflammation and apoptosis signaling'],
  ['p53 tumor suppressor', 'TP53', 'Transcription factor triggering cell cycle arrest or apoptosis in response to DNA damage'],
  ['Cyclin-dependent kinase', 'CDK', 'Protein kinase driving cell cycle progression when bound to cyclin partners'],
  ['G protein subunit', 'GNA', 'Signal transducer coupling G-protein-coupled receptors to downstream effectors'],
  ['Calmodulin', 'CALM', 'Calcium-binding messenger protein regulating kinases, phosphatases, and ion channels'],
  ['Histone', 'HIST', 'Chromatin protein around which DNA winds, regulating gene accessibility'],
  ['Aquaporin', 'AQP', 'Membrane channel protein facilitating rapid water transport across cell membranes'],
  ['Sodium/potassium-transporting ATPase subunit', 'ATP1', 'Ion pump maintaining electrochemical gradients across the plasma membrane'],
  ['Rhodopsin', 'RHO', 'Light-sensitive G-protein-coupled receptor mediating vision in rod photoreceptors'],
  ['Alcohol dehydrogenase', 'ADH', 'Enzyme oxidizing alcohols to aldehydes or ketones using NAD+ as cofactor'],
  ['Amylase', 'AMY', 'Digestive enzyme hydrolyzing starch into maltose and dextrins'],
  ['Pepsin', 'PGA', 'Aspartic protease initiating protein digestion in the acidic stomach environment'],
  ['Trypsin', 'TRY', 'Digestive serine protease cleaving peptide bonds after lysine and arginine residues'],
  ['Chymotrypsinogen', 'CTRB', 'Zymogen precursor of chymotrypsin, activated by trypsin cleavage in the small intestine'],
  ['Elongation factor', 'EEF', 'Facilitates ribosomal translocation and aminoacyl-tRNA delivery during translation'],
  ['Nitrogenase iron protein', 'NIF', 'Component of the nitrogen-fixing enzyme complex reducing atmospheric N2 to ammonia'],
  ['RuBisCO large subunit', 'RBCL', 'Carbon-fixing enzyme catalyzing the first major step of the Calvin cycle in photosynthesis'],
  ['Photosystem II protein', 'PSB', 'Reaction center protein involved in light-driven water oxidation during photosynthesis'],
  ['Chlorophyll a-b binding protein', 'CAB', 'Light-harvesting antenna protein funneling excitation energy to photosystem reaction centers'],
  ['Nitrate reductase', 'NIA', 'Enzyme catalyzing the reduction of nitrate to nitrite in nitrogen assimilation'],
  ['Beta-lactamase', 'BLA', 'Bacterial enzyme hydrolyzing the beta-lactam ring, conferring antibiotic resistance'],
  ['Flagellin', 'FLI', 'Structural subunit of the bacterial flagellar filament enabling motility'],
  ['Green fluorescent protein homolog', 'GFP', 'Fluorescent protein emitting green light upon blue-light excitation, widely used as a reporter'],
  ['Luciferase', 'LUC', 'Enzyme catalyzing light-emitting oxidation of luciferin in bioluminescent organisms'],
  ['Zinc finger protein', 'ZNF', 'DNA-binding transcription factor containing zinc-coordinated finger motifs']
];

const ORGANISMS = [
  'Homo sapiens', 'Mus musculus', 'Rattus norvegicus', 'Danio rerio', 'Drosophila melanogaster',
  'Caenorhabditis elegans', 'Saccharomyces cerevisiae', 'Escherichia coli', 'Bacillus subtilis',
  'Arabidopsis thaliana', 'Oryza sativa', 'Zea mays', 'Gallus gallus', 'Bos taurus',
  'Sus scrofa', 'Xenopus laevis', 'Canis lupus familiaris', 'Pan troglodytes',
  'Macaca mulatta', 'Equus caballus', 'Ovis aries', 'Oryctolagus cuniculus',
  'Schizosaccharomyces pombe', 'Neurospora crassa', 'Dictyostelium discoideum',
  'Plasmodium falciparum', 'Trypanosoma brucei', 'Chlamydomonas reinhardtii',
  'Synechocystis sp. PCC 6803', 'Thermus thermophilus', 'Pyrococcus furiosus',
  'Methanocaldococcus jannaschii', 'Mycobacterium tuberculosis', 'Pseudomonas aeruginosa',
  'Vibrio cholerae', 'Helicobacter pylori', 'Staphylococcus aureus', 'Streptococcus pneumoniae'
];

const CONTEXT_NOTES = [
  'Expressed ubiquitously across tissues.',
  'Highly conserved across vertebrates.',
  'Localizes primarily to the cytoplasm.',
  'Localizes to the mitochondrial matrix.',
  'Membrane-associated under physiological conditions.',
  'Upregulated under cellular stress conditions.',
  'Forms homodimers in its active state.',
  'Requires divalent metal cofactors for activity.',
  'Post-translationally modified by phosphorylation.',
  'Secreted into the extracellular space.',
  'Nuclear-localized during interphase.',
  'Participates in a multi-subunit complex.'
];

const AA = 'ACDEFGHIKLMNPQRSTVWY';
function randomSequence(len) {
  let s = '';
  for (let i = 0; i < len; i++) s += AA[Math.floor(rand() * AA.length)];
  return s;
}

function generateRecords() {
  const records = [];
  let n = 0;
  outer: for (let variant = 1; ; variant++) {
    for (const [famName, genePrefix, funcBase] of FAMILIES) {
      for (const organism of ORGANISMS) {
        if (n >= TARGET) break outer;
        // Not every family/organism/variant combination — thin out pseudo-randomly
        if (rand() < 0.35) continue;
        const gene = `${genePrefix}${variant}`;
        const name = variant === 1 ? `${famName}` : `${famName} isoform ${variant}`;
        const func = `${funcBase}. ${pick(CONTEXT_NOTES)}`;
        records.push({
          name,
          organism,
          gene,
          sequence: randomSequence(randInt(80, 600)),
          function: func,
          source: 'Generated demo record (synthetic dataset, not from a real database)'
        });
        n++;
      }
    }
  }
  return records;
}

async function seed() {
  const existing = await pool.query('SELECT count(*)::int AS c FROM proteins');
  if (existing.rows[0].c >= TARGET) {
    console.log(`Proteins table already has ${existing.rows[0].c} rows — skipping seed.`);
    await pool.end();
    return;
  }
  await pool.query('TRUNCATE protein_embeddings, proteins RESTART IDENTITY CASCADE');

  const records = generateRecords();
  console.log(`Seeding ${records.length} protein records...`);

  for (let i = 0; i < records.length; i += BATCH) {
    const batch = records.slice(i, i + BATCH);
    const values = [];
    const params = [];
    batch.forEach((r, j) => {
      const base = j * 6;
      values.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6})`);
      params.push(r.name, r.organism, r.gene, r.sequence, r.function, r.source);
    });
    const { rows } = await pool.query(
      `INSERT INTO proteins (name, organism, gene, sequence, function, source)
       VALUES ${values.join(',')} RETURNING id`,
      params
    );

    // Embeddings for the same batch
    const eValues = [];
    const eParams = [];
    rows.forEach((row, j) => {
      const r = batch[j];
      const text = `${r.name} ${r.gene} ${r.organism} ${r.function}`;
      const emb = localEmbed(text);
      const base = j * 2;
      eValues.push(`($${base + 1},$${base + 2}::vector)`);
      eParams.push(row.id, toVectorLiteral(emb));
    });
    await pool.query(
      `INSERT INTO protein_embeddings (protein_id, embedding) VALUES ${eValues.join(',')}`,
      eParams
    );
    if ((i / BATCH) % 8 === 0) console.log(`  ${Math.min(i + BATCH, records.length)}/${records.length}`);
  }

  await pool.query('ANALYZE protein_embeddings');
  const final = await pool.query('SELECT count(*)::int AS c FROM proteins');
  console.log(`Done. ${final.rows[0].c} proteins seeded with embeddings.`);
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
