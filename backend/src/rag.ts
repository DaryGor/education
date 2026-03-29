import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { countTerms, tokenize } from "./text.js";
import { ChunkRecord, KnowledgeIndex } from "./types.js";

type KnowledgeBase = {
  chunks: ChunkRecord[];
  index: KnowledgeIndex;
  chunksById: Map<string, ChunkRecord>;
  tokenToIndex: Map<string, number>;
};

type RankedChunk = ChunkRecord & { score: number };

let kbCache: KnowledgeBase | null = null;

async function loadKnowledgeBase(): Promise<KnowledgeBase> {
  if (kbCache) return kbCache;

  const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const chunksPath = path.join(backendRoot, "data", "chunks.json");
  const indexPath = path.join(backendRoot, "data", "index.json");

  const [rawChunks, rawIndex] = await Promise.all([
    readFile(chunksPath, "utf-8"),
    readFile(indexPath, "utf-8")
  ]);

  const chunks = JSON.parse(rawChunks) as ChunkRecord[];
  const index = JSON.parse(rawIndex) as KnowledgeIndex;
  const chunksById = new Map(chunks.map((chunk) => [chunk.id, chunk]));
  const tokenToIndex = new Map(index.vocabulary.map((token, idx) => [token, idx]));

  kbCache = { chunks, index, chunksById, tokenToIndex };
  return kbCache;
}

function buildQueryVector(question: string, index: KnowledgeIndex, tokenToIndex: Map<string, number>): number[] {
  const tokens = tokenize(question);
  const counts = countTerms(tokens);
  const vector = new Array<number>(index.vocabulary.length).fill(0);

  const total = tokens.length;
  if (total === 0) return vector;

  for (const [token, count] of counts.entries()) {
    const tokenIndex = tokenToIndex.get(token);
    if (tokenIndex !== undefined) {
      const tf = count / total;
      vector[tokenIndex] = tf * index.idf[tokenIndex];
    }
  }

  return vector;
}

function cosineSimilarity(left: number[], right: number[], leftNorm: number, rightNorm: number): number {
  if (leftNorm === 0 || rightNorm === 0) return 0;

  let dot = 0;
  for (let i = 0; i < left.length; i += 1) {
    dot += left[i] * right[i];
  }
  return dot / (leftNorm * rightNorm);
}

export async function retrieve(question: string, limit = 3): Promise<ChunkRecord[]> {
  const kb = await loadKnowledgeBase();
  const queryVector = buildQueryVector(question, kb.index, kb.tokenToIndex);
  const queryNorm = Math.sqrt(queryVector.reduce((sum, value) => sum + value * value, 0));

  const ranked: RankedChunk[] = kb.index.documents
    .map((document) => {
      const chunk = kb.chunksById.get(document.chunkId);
      if (!chunk) return null;
      const score = cosineSimilarity(queryVector, document.vector, queryNorm, document.norm);
      return { ...chunk, score };
    })
    .filter((item): item is RankedChunk => item !== null && item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return ranked.map(({ score: _score, ...chunk }) => chunk);
}

export function generateAnswer(question: string, chunks: ChunkRecord[]): string {
  if (chunks.length === 0) {
    return `Я не нашел релевантный фрагмент в индексированной базе знаний для вопроса: "${question}". Попробуй переформулировать и использовать термины из продукта.`;
  }

  const context = chunks.map((chunk) => chunk.text).join(" ");
  return `По документации: ${context} Рекомендую сначала дойти до минимального рабочего сценария, а затем усложнять настройки.`;
}
