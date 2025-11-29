// evaluate.js
import { retrieveRelevantChunks } from "./scripts/rag-system.js";

const tests = [
  { q: "How long should I marinate chicken for best flavor?", expect: ["marinat", "chicken", "1 hour", "overnight"] },
  { q: "What temperature is ideal for baking a chocolate cake?", expect: ["350", "bake", "oven"] },
  { q: "How do I make a basic vinaigrette?", expect: ["vinegar", "olive oil", "whisk", "mustard"] },
  { q: "What's a good way to prevent rice from sticking?", expect: ["rinse", "rice", "wash", "starch"] },
  { q: "How to tell when fish is cooked?", expect: ["opaque", "flaky", "internal temperature"] },
  { q: "What are common substitutions for eggs in baking?", expect: ["applesauce", "flax", "banana", "egg replacer"] },
  { q: "How long to simmer beef stew for tender meat?", expect: ["simmer", "2 hours", "low heat", "tender"] },
  { q: "How to bloom gelatin properly?", expect: ["bloom", "cold water", "hydrate"] },
  { q: "What is the ratio for basic stock to water?", expect: ["ratio", "1:4", "stock", "water"] },
  { q: "How to keep roasted vegetables crispy?", expect: ["high heat", "single layer", "dry", "roast"] }
];

async function runEval() {
  let correct = 0;

  for (const t of tests) {
    const retrieved = await retrieveRelevantChunks(t.q, 3);
    const combined = retrieved.map(r => r.text.toLowerCase()).join(" ");
    const matched = t.expect.some(keyword => combined.includes(keyword.toLowerCase()));
    console.log(`Q: ${t.q}`);
    console.log(` Top sources: ${retrieved.map(r => r.filename + "[chunk " + r.chunk_id + "]").join(", ")}`);
    console.log(` Expected keywords: ${t.expect.join(", ")}`);
    console.log(` Match found in top-3? ${matched ? "YES" : "NO"}`);
    console.log("-".repeat(40));
    if (matched) correct++;
  }

  console.log(`\nRetrieval accuracy (simple keyword check): ${(correct / tests.length * 100).toFixed(1)}% (${correct}/${tests.length})`);
}

runEval().catch(err => {
  console.error("Evaluation error:", err);
});
