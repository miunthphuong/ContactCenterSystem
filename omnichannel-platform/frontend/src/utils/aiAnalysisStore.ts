import { AIAnalysis } from '../types';

const STORAGE_KEY = 'ai_analyses';

export function saveAnalysis(analysis: AIAnalysis): void {
  const all = loadAllAnalyses();
  all.unshift(analysis);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function loadAllAnalyses(): AIAnalysis[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function loadAnalysisById(id: string): AIAnalysis | null {
  return loadAllAnalyses().find((a) => a.id === id) ?? null;
}

export function deleteAnalysis(id: string): void {
  const filtered = loadAllAnalyses().filter((a) => a.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function clearAllAnalyses(): void {
  localStorage.removeItem(STORAGE_KEY);
}
