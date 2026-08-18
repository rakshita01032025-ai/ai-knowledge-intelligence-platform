const config = require('../config');

function buildPrompt(question, records) {
  const context = records
    .map(
      (r, i) =>
        `[${i + 1}] ${r.name} | organism: ${r.organism} | gene: ${r.gene}\nFunction: ${r.function}\nSource: ${r.source}`
    )
    .join('\n\n');
  return `You are a protein knowledge assistant. Answer the user's question using ONLY the protein records below. Cite records as [1], [2], etc. If the records don't contain the answer, say so.\n\nProtein records:\n${context}\n\nQuestion: ${question}`;
}

async function anthropicComplete(prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: config.llmModel,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!res.ok) throw new Error(`Anthropic API failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

async function openaiComplete(prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`
    },
    body: JSON.stringify({
      model: config.llmModel || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!res.ok) throw new Error(`OpenAI API failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

/** Offline fallback: composes a grounded answer directly from retrieved records. */
function mockComplete(question, records) {
  if (!records.length) {
    return 'No relevant protein records were found for this question.';
  }
  const lines = records
    .slice(0, 3)
    .map((r, i) => `[${i + 1}] ${r.name} (${r.gene}, ${r.organism}): ${r.function}`);
  return (
    `Based on the retrieved records, the most relevant proteins for "${question}" are:\n\n` +
    lines.join('\n') +
    '\n\n(Mock LLM response — set LLM_PROVIDER and an API key in .env for AI-generated answers.)'
  );
}

async function answer(question, records) {
  const prompt = buildPrompt(question, records);
  if (config.llmProvider === 'anthropic' && config.anthropicApiKey) return anthropicComplete(prompt);
  if (config.llmProvider === 'openai' && config.openaiApiKey) return openaiComplete(prompt);
  return mockComplete(question, records);
}

module.exports = { answer, buildPrompt, mockComplete };
