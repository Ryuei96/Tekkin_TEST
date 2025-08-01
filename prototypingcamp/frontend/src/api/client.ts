import axios from 'axios';

// バックエンドAPIのURL（環境変数または設定値から取得）
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// APIクライアントの設定
const apiClient = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : API_URL,
  timeout: 60000, // 60秒のタイムアウト（分析に時間がかかる可能性があるため）
});

// レスポンスの型定義
export interface AnalysisResponse {
  status: string;
  message: string;
  results?: Record<string, any>;
  log_file?: string;
  result_file?: string;
}

export interface PartAnalysisResponse {
  status: string;
  part_number: string;
  analysis_text?: string;
  error?: string;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
}

export interface ApiInfoResponse {
  message: string;
  version: string;
  endpoints: Record<string, string>;
}

// APIクライアント関数
export const pdfAnalysisApi = {
  // ヘルスチェック
  healthCheck: async (): Promise<HealthResponse> => {
    const response = await apiClient.get('/health');
    return response.data;
  },

  // API情報取得
  getApiInfo: async (): Promise<ApiInfoResponse> => {
    const response = await apiClient.get('/');
    return response.data;
  },

  // 全鉄筋分析（P1-P12）
  analyzeAllParts: async (): Promise<AnalysisResponse> => {
    const response = await apiClient.post('/analyze');
    return response.data;
  },

  // 指定鉄筋分析
  analyzeSpecificParts: async (partNumbers: string[]): Promise<AnalysisResponse> => {
    const response = await apiClient.post('/analyze/parts', {
      part_numbers: partNumbers
    });
    return response.data;
  },

  // 単一鉄筋分析
  analyzeSinglePart: async (partNumber: string): Promise<PartAnalysisResponse> => {
    const response = await apiClient.get(`/analyze/${partNumber}`);
    return response.data;
  },

  // PDFファイルアップロード
  uploadPDF: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/upload-pdf', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // PDFファイルリスト取得
  getPDFFiles: async (): Promise<any> => {
    const response = await apiClient.get('/pdf-files');
    return response.data;
  },

  // PDFファイル選択
  selectPDF: async (filename: string): Promise<any> => {
    const response = await apiClient.post('/select-pdf', { filename });
    return response.data;
  },

  // PDFファイル削除
  deletePDF: async (filename: string): Promise<any> => {
    const response = await apiClient.delete(`/pdf-files/${filename}`);
    return response.data;
  },

  // 鉄筋記載箇所調査
  searchLocation: async (partNumber: string): Promise<any> => {
    const response = await apiClient.post('/search-location', {
      part_number: partNumber
    });
    return response.data;
  }
};