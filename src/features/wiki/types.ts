export type WikiDocumentStatus = 'CURRENT' | 'SUPERSEDED';
export type WikiAudience = 'NEW_HIRE';

export interface WikiDatasetInfo {
  name: string;
  description: string;
  generatedAt: string;
  years: number[];
  documentCount: number;
  documentsPerYear: Record<string, number>;
  sourceKind: 'external-company-board-export' | string;
}

export interface WikiAttachment {
  attachmentId: string;
  name: string;
  extension: string;
  mimeType: string;
  size: number;
  relativeSourcePath: string;
  searchable: boolean;
  textExtractionStatus: string;
}

export interface WikiDocumentRecord {
  documentId: string;
  versionGroupId: string;
  title: string;
  category: string;
  audiences: WikiAudience[];
  onboardingPriority?: 1 | 2 | 3;
  year: number;
  version: string;
  status: WikiDocumentStatus;
  department: string;
  author: string;
  sourcePostId: string;
  publishedAt: string;
  effectiveAt: string;
  supersedesId: string | null;
  keywords: string[];
  summary: string;
  extractedText: string;
  changeNote: string;
  independent: boolean;
  sourceHtmlPath: string;
  fileSizeBytes: number;
  sha256: string;
  attachments: WikiAttachment[];
  sourceProvenance: string;
}

export interface WikiVersionGroup {
  versionGroupId: string;
  title: string;
  versions: string[];
  currentId: string;
}

export interface WikiDatasetIndex {
  dataset: WikiDatasetInfo;
  categories: string[];
  versionGroups: WikiVersionGroup[];
  documents: WikiDocumentRecord[];
}

export interface WikiTextContentBlock {
  type: 'paragraph' | 'bullet' | 'step' | 'callout';
  text: string;
}

export interface WikiTableContentBlock {
  type: 'table';
  columns: string[];
  rows: string[][];
}

export type WikiContentBlock = WikiTextContentBlock | WikiTableContentBlock;

export interface WikiContentSection {
  title: string;
  blocks: WikiContentBlock[];
}

export interface WikiDocumentContent {
  sections: WikiContentSection[];
}

export interface WikiDocument extends WikiDocumentRecord {
  content: WikiDocumentContent;
}

export interface WikiSearchChunk {
  chunkId: string;
  documentId: string;
  versionGroupId: string;
  title: string;
  category: string;
  audiences: WikiAudience[];
  onboardingPriority?: 1 | 2 | 3;
  version: string;
  status: WikiDocumentStatus;
  department: string;
  year: number;
  publishedAt: string;
  effectiveAt: string;
  keywords: string[];
  chunkIndex: number;
  content: string;
}

export interface WikiSearchIndex {
  generatedAt: string;
  documentCount: number;
  chunkCount: number;
  chunks: WikiSearchChunk[];
}

export type WikiChatConfidence = 'grounded' | 'limited' | 'clarify' | 'refused';

export interface WikiChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  sourceDocumentIds?: string[];
}

export interface WikiChatSource {
  documentId: string;
  title: string;
  category: string;
  version: string;
  status: WikiDocumentStatus;
  department: string;
  effectiveAt: string;
  detailUrl: string;
}

export interface WikiChatResponse {
  answer: string;
  sources: WikiChatSource[];
  confidence: WikiChatConfidence;
  provider: 'gateway' | 'extractive';
}

export type WikiLoadStatus = 'loading' | 'loaded' | 'error';
