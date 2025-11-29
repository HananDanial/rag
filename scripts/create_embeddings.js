// scripts/create-embeddings.js
import { loadKnowledgeBase, createEmbedding, saveJSON } from "../utils.js";
import path from "path";
import fs from "fs/promises";

const OUT_FILE = "./knowledge-base-index.json";

async function createKnowledgeBaseIndex() {
  console.log("==== creating knowledge base index ====");

  // step1: load documents
  console.log("loading documents from knowledge base");
  const documents = await loadKnowledgeBase("./knowledge-base");

  // step2 : create embeddings for each chunk
  const index = [];
  let totalChunks = 0;

  for (const doc of documents) {
    console.log(`Document: ${doc.filename} — chunks: ${doc.chunks.length}`);

    for (let i = 0; i < doc.chunks.length; i++) {
      const chunkText = doc.chunks[i];
      // create embedding (await)
      const embedding = await createEmbedding(chunkText);

      index.push({
        id: `${doc.filename}-chunk-${i}`,
        filename: doc.filename,
        chunk_id: i,
        text: chunkText,
        embedding: embedding
      });

      totalChunks++;
    }
  }

  // step3: save index to file
  console.log(`saving ${totalChunks} chunks to ${OUT_FILE}`);
  await saveJSON(OUT_FILE, index);
  console.log("done");
}

createKnowledgeBaseIndex().catch(err => {
  console.error("Error building index:", err);
  process.exit(1);
});
