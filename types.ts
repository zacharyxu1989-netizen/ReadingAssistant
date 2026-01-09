export type ReadingStatus = 'toread' | 'reading' | 'read' | 'abandoned';

export interface Note {
  id: string;
  content: string;
  type: 'quote' | 'thought' | 'summary';
  pageNumber?: string;
  tags: string[];
  createdAt: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  publishedDate?: string;
  coverUrl?: string;
  coverStyle: string; // CSS gradient string or solid color
  description: string;
  status: ReadingStatus;
  rating: number; // 0-5
  addedAt: number;
  finishedAt?: number;
  notes: Note[];
  totalPages: number;
  currentPage: number;
}

export interface AIBookParseResponse {
  title: string;
  author: string;
  description: string;
  publisher: string;
  publishedDate: string;
  totalPages: number;
  suggestedColor: string; // Hex code or tailwind class hint
  genre: string;
}
