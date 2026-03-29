export type ChunkRecord = {
  id: string;
  title: string;
  text: string;
  tags: string[];
};

export type IndexedDocument = {
  chunkId: string;
  vector: number[];
  norm: number;
};

export type KnowledgeIndex = {
  version: number;
  builtAt: string;
  vocabulary: string[];
  idf: number[];
  documents: IndexedDocument[];
};
