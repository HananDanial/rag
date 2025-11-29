// scripts/rag-system.js
import { loadJSON, createEmbedding, getChatCompletion, cosineSimilarity } from "../utils.js";

export async function retrieveRelevantChunks(query, topK = 3) {
  // step1: load knowledge base index
  const index = await loadJSON("./knowledge-base-index.json");

  // step2: create embedding for query
  const queryEmbedding = await createEmbedding(query);

  // step3: calculate similarity between query embedding and each chunk embedding
  const similarChunks = index.map(item => {
    const similarityScore = cosineSimilarity(queryEmbedding, item.embedding);
    return { ...item, similarityScore };
  });

  // step4: sort chunks by similarity score desc
  similarChunks.sort((a, b) => b.similarityScore - a.similarityScore);

  // step5: return top most similar chunks
  return similarChunks.slice(0, topK);
}

export async function answerQuery(question, topK = 3) {
  const relevantChunks = await retrieveRelevantChunks(question, topK);

  const context = relevantChunks.map(chunk => `Source: ${chunk.filename} (chunk ${chunk.chunk_id})\n${chunk.text}`).join("\n\n---\n\n");

  const messages = [
    {
      role: "system",
      content: "You are a helpful assistant. Use provided context to answer the question. Always include short source attributions (filename and chunk id). If context doesn't contain the answer, say you don't know and avoid hallucination."
    },
    {
      role: "user",
      content: `Context:\n${context}\n\nQuestion: ${question}`
    }
  ];

  const result = await getChatCompletion(messages, { temperature: 0.1, maxTokens: 500 });

  return {
    answer: result.content,
    usage: result.usage,
    retrieved: relevantChunks
  };
}
