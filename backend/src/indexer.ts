import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { docs } from "./docs.js";
import { countTerms, tokenize } from "./text.js";
import { ChunkRecord, KnowledgeIndex } from "./types.js";

function toChunks(): ChunkRecord[] {
  return docs.map((doc) => ({
    id: doc.id,
    title: doc.title,
    text: doc.text,
    tags: doc.tags
  }));
}

function buildVocabulary(chunks: ChunkRecord[]): string[] {
  const vocabularySet = new Set<string>();
  for (const chunk of chunks) {
    const tokens = tokenize(`${chunk.title} ${chunk.text} ${chunk.tags.join(" ")}`);
    for (const token of tokens) {
      vocabularySet.add(token);
    }
  }
  return Array.from(vocabularySet).sort((a, b) => a.localeCompare(b));
}

function buildIndex(chunks: ChunkRecord[]): KnowledgeIndex {
  const vocabulary = buildVocabulary(chunks);
  const tokenToIndex = new Map(vocabulary.map((token, index) => [token, index]));
  const documentFrequency = new Array<number>(vocabulary.length).fill(0);

  const termCountsPerDoc = chunks.map((chunk) => {
    const tokens = tokenize(`${chunk.title} ${chunk.text} ${chunk.tags.join(" ")}`);
    const counts = countTerms(tokens);
    for (const token of new Set(tokens)) {
      const tokenIndex = tokenToIndex.get(token);
      if (tokenIndex !== undefined) {
        documentFrequency[tokenIndex] += 1;
      }
    }
    return { chunkId: chunk.id, counts, totalTokens: tokens.length };
  });

  const totalDocs = chunks.length;
  const idf = documentFrequency.map((df) => Math.log((totalDocs + 1) / (df + 1)) + 1);

  const documents = termCountsPerDoc.map(({ chunkId, counts, totalTokens }) => {
    const vector = new Array<number>(vocabulary.length).fill(0);
    if (totalTokens > 0) {
      for (const [token, count] of counts.entries()) {
        const tokenIndex = tokenToIndex.get(token);
        if (tokenIndex !== undefined) {
          const tf = count / totalTokens;
          vector[tokenIndex] = tf * idf[tokenIndex];
        }
      }
    }

    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    return { chunkId, vector, norm };
  });

  return {
    version: 1,
    builtAt: new Date().toISOString(),
    vocabulary,
    idf,
    documents
  };
}

async function main() {
  const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const dataDir = path.join(backendRoot, "data");
  const chunksPath = path.join(dataDir, "chunks.json");
  const indexPath = path.join(dataDir, "index.json");

  const chunks = toChunks();
  const index = buildIndex(chunks);

  await mkdir(dataDir, { recursive: true });
  await writeFile(chunksPath, JSON.stringify(chunks, null, 2), "utf-8");
  await writeFile(indexPath, JSON.stringify(index, null, 2), "utf-8");

  console.log(`Indexed ${chunks.length} chunks`);
  console.log(`Vocabulary size: ${index.vocabulary.length}`);
  console.log(`Saved: ${chunksPath}`);
  console.log(`Saved: ${indexPath}`);
}

main().catch((error) => {
  console.error("Indexing failed:", error);
  process.exit(1);
});
