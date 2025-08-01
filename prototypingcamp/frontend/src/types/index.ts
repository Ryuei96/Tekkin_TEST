// 分析結果の型定義
export interface AnalysisResult {
  part_number: string;
  status: 'success' | 'error' | 'loading';
  analysis_text?: string;
  error?: string;
  timestamp?: string;
}

// 鉄筋選択の状態
export interface PartSelection {
  [key: string]: boolean; // P1: true, P2: false, R1: true, etc.
}

// 分析状態
export type AnalysisStatus = 'idle' | 'loading' | 'success' | 'error';

// 分析モード
export type AnalysisMode = 'all' | 'selected' | 'custom';

// 記載箇所調査結果の型定義
export interface LocationSearchResult {
  status: string;
  part_number: string;
  search_result?: string;
  error?: string;
}