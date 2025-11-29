// utils.js
import OpenAI from "openai";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function createEmbedding(text) {
  try {
    const res = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });
    return res.data[0].embedding;
  } catch (error) {
    console.error("Error creating embeddings:", error);
    throw error;
  }
}

export function cosineSimilarity(vecA, vecB) {
  const dotProduct = vecA.reduce((acc, val, i) => acc + val * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((acc, val) => acc + val * val, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((acc, val) => acc + val * val, 0));
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
}

export function chunkText(text, chunkSize = 500, overlap = 50) {
  const chunks = [];
  const words = text.split(/\s+/);
  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(" ");
    if (chunk.trim().length > 0) {
      chunks.push(chunk.trim());
    }
  }
  return chunks;
}

export async function loadKnowledgeBase(directory = "./knowledge-base") {
  const documents = [];
  try {
    const files = await fs.readdir(directory);
    for (const file of files) {
      if (file.endsWith(".txt")) {
        const filePath = path.join(directory, file);
        const content = await fs.readFile(filePath, "utf-8");
        documents.push({
          filename: file,
          content: content,
          chunks: chunkText(content),
        });
      }
    }
    return documents;
  } catch (error) {
    console.error("Error loading knowledge base:", error);
    throw error;
  }
}

export async function getChatCompletion(messages, options = {}) {
  try {
    const res = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: messages,
      temperature: options.temperature ?? 0.2,
      max_tokens: options.maxTokens ?? 600,
    });

    // return content and usage (so CLI can show token usage)
    return {
      content: res.choices[0].message.content,
      usage: res.usage || null
    };
  } catch (error) {
    console.error("Error getting chat completion:", error);
    throw error;
  }
}

export async function saveJSON(filename, data) {
  await fs.writeFile(filename, JSON.stringify(data, null, 2), "utf-8");
}

export async function loadJSON(filename) {
  const content = await fs.readFile(filename, "utf-8");
  return JSON.parse(content);
}

/**
 * Estimate cost (USD) from token usage. This is approximate and uses a
 * baseline of $0.002 / 1k tokens for gpt-3.5-turbo. Adjust if different.
 */
export function estimateCostFromUsage(usage, modelName = "gpt-3.5-turbo") {
  if (!usage) return { estimatedUSD: 0, note: "no usage data" };
  // token count:
  const total = usage.total_tokens ?? (usage.prompt_tokens || 0) + (usage.completion_tokens || 0);
  // default price per 1k tokens (approx): $0.002 for gpt-3.5-turbo
  const pricePer1k = modelName.startsWith("gpt-3.5") ? 0.002 : 0.03; // fallback for others
  const estimatedUSD = (total / 1000) * pricePer1k;
  return { estimatedUSD, totalTokens: total, pricePer1k };
}
