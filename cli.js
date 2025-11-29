// cli.js
import readlineSync from "readline-sync";
import { retrieveRelevantChunks, answerQuery } from "./scripts/rag-system.js";
import { loadJSON } from "./utils.js";
import fs from "fs/promises";

function printDivider() {
  console.log("-".repeat(60));
}

async function viewFullDocument(filename) {
  try {
    const content = await fs.readFile(`./knowledge-base/${filename}`, "utf-8");
    console.log(`\n===== Full document: ${filename} =====\n`);
    console.log(content);
    console.log("\n" + "=".repeat(60) + "\n");
  } catch (err) {
    console.error("Error reading file:", err);
  }
}

async function interactive() {
  console.log("RAG Recipe Q&A CLI");
  printDivider();

  while (true) {
    const question = readlineSync.question("\nEnter a question (or type 'exit' to quit, 'list' to list docs): ");

    if (!question) continue;
    if (question.toLowerCase() === "exit") break;
    if (question.toLowerCase() === "list") {
      const index = await loadJSON("./knowledge-base-index.json");
      const names = [...new Set(index.map(i => i.filename))];
      console.log("Knowledge base documents:");
      names.forEach(n => console.log(" - " + n));
      continue;
    }
    if (question.toLowerCase().startsWith("view ")) {
      const filename = question.slice(5).trim();
      await viewFullDocument(filename);
      continue;
    }

    // run retrieval first to display top-3
    console.log("\nRetrieving top 3 chunks...");
    const retrieved = await retrieveRelevantChunks(question, 3);
    retrieved.forEach((r, idx) => {
      console.log(`\n[${idx + 1}] ${r.filename} (chunk ${r.chunk_id}) — similarity: ${r.similarityScore.toFixed(4)}`);
      console.log(r.text.slice(0, 400) + (r.text.length > 400 ? "..." : ""));
    });

    printDivider();
    const answerWrap = await answerQuery(question, 3);
    console.log("\nAnswer:\n");
    console.log(answerWrap.answer);
    printDivider();

    if (answerWrap.usage) {
      const tokens = answerWrap.usage.total_tokens ?? (answerWrap.usage.prompt_tokens + answerWrap.usage.completion_tokens);
      // estimate cost using utils.estimateCostFromUsage is not exported here - simple calc:
      const estimatedUSD = (tokens / 1000) * 0.002; // approx
      console.log(`Token usage: ${tokens} tokens (approx). Estimated cost this query: $${estimatedUSD.toFixed(6)} (approx)`);
    } else {
      console.log("Token usage: not reported");
    }

    // ask if user wants to view any of the source files fully
    const view = readlineSync.question("\nView full source doc? (enter number 1-3 to open, or press enter to continue): ");
    if (["1", "2", "3"].includes(view)) {
      const idx = parseInt(view, 10) - 1;
      await viewFullDocument(retrieved[idx].filename);
    }
  }

  console.log("Goodbye!");
}

interactive().catch(err => {
  console.error("CLI error:", err);
});
