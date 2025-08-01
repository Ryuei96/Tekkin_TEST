import boto3
import base64
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any, List
from fastapi import FastAPI, HTTPException, BackgroundTasks, UploadFile, File
from fastapi.responses import JSONResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import os
import shutil

# bedrockのconverse apiを使用して、添付したPDFの分析を行います。

# FastAPIアプリケーションの初期化
app = FastAPI(
    title="鉄筋図面分析API",
    description="BedrockのConverse APIを使用して鉄筋図面PDFファイルを分析するAPIサーバー",
    version="1.0.0"
)

# CORS設定（フロントエンドとの連携のため）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],  # デプロイ環境用に全てのオリジンを許可
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 静的ファイルの設定（staticディレクトリが存在する場合のみ）
if os.path.exists("static"):
    app.mount("/static", StaticFiles(directory="static"), name="static")

# リクエスト・レスポンスモデルの定義
class AnalysisRequest(BaseModel):
    part_numbers: Optional[List[str]] = None  # 分析する鉄筋番号のリスト（例: ["P1", "P2", "R1"]）
    
class AnalysisResponse(BaseModel):
    status: str
    message: str
    results: Optional[Dict[str, Any]] = None
    log_file: Optional[str] = None
    result_file: Optional[str] = None

class PartAnalysisResponse(BaseModel):
    status: str
    part_number: str
    analysis_text: Optional[str] = None
    error: Optional[str] = None

class PDFUploadResponse(BaseModel):
    status: str
    message: str
    filename: Optional[str] = None
    file_size: Optional[int] = None

class PDFListResponse(BaseModel):
    status: str
    files: List[Dict[str, Any]]
    current_file: Optional[str] = None

class LocationSearchRequest(BaseModel):
    part_number: str  # 調査対象の鉄筋符号（例: "P53"）

class LocationSearchResponse(BaseModel):
    status: str
    part_number: str
    search_result: Optional[str] = None
    error: Optional[str] = None

class PDFAnalyzer:
    """
    BedrockのConverse APIを使用してPDFファイルを分析するクラス
    """
    
    def __init__(self, region_name: str = "us-east-1", log_file: str = "analysis_log.txt", pdf_file: str = "prototypingcamp.pdf"):
        """
        PDFAnalyzerを初期化
        
        Args:
            region_name (str): AWSリージョン名
            log_file (str): ログファイルのパス
            pdf_file (str): 分析対象のPDFファイルパス
        """
        # 環境変数からAWS認証情報を取得（デプロイ環境用）
        aws_access_key = os.environ.get('AWS_ACCESS_KEY_ID', None)
        aws_secret_key = os.environ.get('AWS_SECRET_ACCESS_KEY', None)
        
        # 認証情報がある場合は使用、ない場合はデフォルト認証情報を使用
        if aws_access_key and aws_secret_key:
            self.bedrock_client = boto3.client(
                'bedrock-runtime', 
                region_name=region_name,
                aws_access_key_id=aws_access_key,
                aws_secret_access_key=aws_secret_key
            )
        else:
            self.bedrock_client = boto3.client('bedrock-runtime', region_name=region_name)
        self.model_id = "us.anthropic.claude-3-7-sonnet-20250219-v1:0"
        self.log_file = log_file
        self.pdf_file = pdf_file
        
        # ログ設定
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler(self.log_file, encoding='utf-8'),
                logging.StreamHandler()  # コンソールにも出力
            ]
        )
        self.logger = logging.getLogger(__name__)
        
    def analyze_pdf_part(self, part_number: str) -> Dict[str, Any]:
        """
        指定された鉄筋番号についてPDFファイルを分析する
        
        Args:
            part_number (str): 分析する鉄筋番号（例: "P1", "P2", "R1", ...）
            
        Returns:
            Dict[str, Any]: 分析結果
        """
        if not os.path.exists(self.pdf_file):
            raise FileNotFoundError(f"PDFファイルが見つかりません: {self.pdf_file}")
            
        with open(self.pdf_file, "rb") as f:
            pdf = f.read()

            analysis_prompt = f"""
            添付した資料中の8-D16X1680 は鉄筋の個数と型と長さを表しています。「８」の部分が個数で、「D16」が鉄筋の直径、「1680」鉄筋の長さを表しています。
            図面の中で「{part_number}」とタグ付けられた鉄筋は添付した資料の「鉄筋表」に記載のある「符号」の「{part_number}」と数が一致しているかを調査します。
            """
            
            # Converse APIへのリクエスト構築
            messages = [
                {
                    "role": "user",
                    "content": [
                        {
                            "document": {
                                "name": "PDF Document",
                                "format": "pdf",
                                "source": {"bytes": pdf},
                            }
                        },
                        {
                            "text": analysis_prompt
                        }
                    ]
                }
            ]
            
            # Bedrock Converse APIを呼び出し
            response = self.bedrock_client.converse(
                modelId=self.model_id,
                messages=messages,
                inferenceConfig={
                    "maxTokens": 4000,
                    "temperature": 0.1,
                    "topP": 0.9
                }
            )
            
            return response
    
    def analyze_all_parts(self) -> Dict[str, Any]:
        """
        P1からP12まで全ての鉄筋を順番に分析する
        
        Returns:
            Dict[str, Any]: 全ての分析結果
        """
        results = {}
        
        # 分析開始をログに記録
        self.logger.info("=== 鉄筋図面分析を開始します ===")
        self.logger.info(f"分析対象: P1からP12まで（合計12個の鉄筋）")
        
        for i in range(1, 13):  # P1からP12まで
            part_number = f"P{i}"
            self.logger.info(f"\n=== {part_number}の分析を開始します ===")
            
            try:
                result = self.analyze_pdf_part(part_number)
                results[part_number] = result
                
                # 結果をログに記録
                if 'output' in result and 'message' in result['output']:
                    content = result['output']['message']['content']
                    if content and len(content) > 0 and 'text' in content[0]:
                        self.logger.info(f"{part_number}の分析結果:")
                        self.logger.info(content[0]['text'])
                        self.logger.info("-" * 50)
                    else:
                        self.logger.warning(f"{part_number}: 分析結果のテキストが取得できませんでした")
                else:
                    self.logger.warning(f"{part_number}: 予期しない応答形式です")
                
            except Exception as e:
                error_msg = f"{part_number}の分析中にエラーが発生しました: {str(e)}"
                self.logger.error(error_msg)
                results[part_number] = {"error": str(e)}
        
        return results
    
    def search_part_location(self, part_number: str) -> Dict[str, Any]:
        """
        指定された鉄筋符号の記載箇所を詳細に調査する
        
        Args:
            part_number (str): 調査対象の鉄筋符号（例: "P53"）
            
        Returns:
            Dict[str, Any]: 調査結果
        """
        if not os.path.exists(self.pdf_file):
            raise FileNotFoundError(f"PDFファイルが見つかりません: {self.pdf_file}")
            
        with open(self.pdf_file, "rb") as f:
            pdf = f.read()

            search_prompt = f"""
調査対象の鉄筋({part_number}と表記される。)が添付した資料のどこにあるかを調査して報告します。

## 調査対象の図面
橋台配筋図、橋台構造図

## 図面の見方
各オブジェクトの図の上には「1-1」のようにオブジェクトに名前が付与されています。

## 調査方法
1. 全てのページを注意深く調査します。
2. 細かな字で書かれている場合や、オブジェクトとの重なりによって、見えづらい場合があります。
3. 鉄筋配筋図は丸の中に「{part_number}」と書かれています。
4. 鉄筋加工図は丸の中に「{part_number}」と書かれています。
5. 鉄筋表では「符号」に「{part_number}」と書かれています。

## 調査対象の鉄筋
{part_number}

## 報告形式
以下の形式で報告してください：

### 調査結果: {part_number}

**発見箇所:**
1. [ページ名/図面名] - [具体的な位置や説明]
2. [ページ名/図面名] - [具体的な位置や説明]
...

**詳細情報:**
- 鉄筋表での記載: [あり/なし] - [詳細]
- 配筋図での記載: [あり/なし] - [詳細]
- 加工図での記載: [あり/なし] - [詳細]

**総括:**
[調査対象の鉄筋が図面上でどのように使用されているかの総合的な説明]
            """
            
            # Converse APIへのリクエスト構築
            messages = [
                {
                    "role": "user",
                    "content": [
                        {
                            "document": {
                                "name": "Rebar Drawing Document",
                                "format": "pdf",
                                "source": {"bytes": pdf},
                            }
                        },
                        {
                            "text": search_prompt
                        }
                    ]
                }
            ]
            
            # Bedrock Converse APIを呼び出し
            response = self.bedrock_client.converse(
                modelId=self.model_id,
                messages=messages,
                inferenceConfig={
                    "maxTokens": 4000,
                    "temperature": 0.1,
                    "topP": 0.9
                }
            )
            
            return response

# グローバルなPDFAnalyzerインスタンスと現在のPDFファイル
analyzer_instance = None
current_pdf_file = "prototypingcamp.pdf"  # デフォルトのPDFファイル

# アップロードされたPDFファイルを保存するディレクトリ
UPLOAD_DIR = "uploaded_pdfs"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def get_analyzer():
    """PDFAnalyzerのシングルトンインスタンスを取得"""
    global analyzer_instance, current_pdf_file
    if analyzer_instance is None or analyzer_instance.pdf_file != current_pdf_file:
        log_filename = f"pdf_analysis_api_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
        analyzer_instance = PDFAnalyzer(log_file=log_filename, pdf_file=current_pdf_file)
    return analyzer_instance

def set_current_pdf(pdf_path: str):
    """現在のPDFファイルを設定"""
    global current_pdf_file, analyzer_instance
    current_pdf_file = pdf_path
    analyzer_instance = None  # インスタンスをリセットして次回取得時に新しいPDFで初期化

def get_uploaded_files():
    """アップロードされたPDFファイルのリストを取得"""
    files = []
    
    # デフォルトファイルを追加
    if os.path.exists("prototypingcamp.pdf"):
        stat = os.stat("prototypingcamp.pdf")
        files.append({
            "filename": "prototypingcamp.pdf",
            "display_name": "prototypingcamp.pdf (デフォルト)",
            "size": stat.st_size,
            "upload_time": datetime.fromtimestamp(stat.st_mtime).isoformat(),
            "is_default": True
        })
    
    # アップロードされたファイルを追加
    if os.path.exists(UPLOAD_DIR):
        for filename in os.listdir(UPLOAD_DIR):
            if filename.lower().endswith('.pdf'):
                filepath = os.path.join(UPLOAD_DIR, filename)
                stat = os.stat(filepath)
                files.append({
                    "filename": filename,
                    "display_name": filename,
                    "size": stat.st_size,
                    "upload_time": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                    "is_default": False
                })
    
    # アップロード時間でソート（新しい順）
    files.sort(key=lambda x: x["upload_time"], reverse=True)
    return files

def save_results_to_file(results: Dict[str, Any]) -> str:
    """分析結果をJSONファイルに保存"""
    result_filename = f"analysis_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    # Bedrockのレスポンスをシリアライズ可能な形式に変換
    serializable_results = {}
    for part, result in results.items():
        if "error" in result:
            serializable_results[part] = result
        else:
            # レスポンスの主要部分のみを抽出
            if 'output' in result and 'message' in result['output']:
                content = result['output']['message']['content']
                if content and len(content) > 0 and 'text' in content[0]:
                    serializable_results[part] = {
                        "analysis_text": content[0]['text'],
                        "timestamp": datetime.now().isoformat()
                    }
                else:
                    serializable_results[part] = {"error": "分析結果のテキストが取得できませんでした"}
            else:
                serializable_results[part] = {"error": "予期しない応答形式です"}
    
    with open(result_filename, 'w', encoding='utf-8') as f:
        json.dump(serializable_results, f, ensure_ascii=False, indent=2)
    
    return result_filename

# APIエンドポイントの定義

@app.get("/")
async def root():
    """API情報を返す（フロントエンドは別サーバーで動作）"""
    return {
        "message": "鉄筋図面分析APIサーバー",
        "version": "1.0.0",
        "frontend_url": "http://localhost:5173",
        "docs_url": "/docs",
        "endpoints": {
            "GET /": "API情報",
            "GET /api": "API詳細情報",
            "POST /analyze": "全鉄筋分析（P1-P12）",
            "POST /analyze/parts": "指定鉄筋分析",
            "GET /analyze/{part_number}": "単一鉄筋分析",
            "POST /search-location": "鉄筋記載箇所調査",
            "GET /health": "ヘルスチェック"
        }
    }

@app.get("/api", response_model=dict)
async def api_info():
    """APIの基本情報を返す"""
    return {
        "message": "鉄筋図面分析APIサーバーへようこそ",
        "version": "1.0.0",
        "endpoints": {
            "GET /": "フロントエンド",
            "GET /api": "API情報",
            "POST /analyze": "全鉄筋分析（P1-P12）",
            "POST /analyze/parts": "指定鉄筋分析",
            "GET /analyze/{part_number}": "単一鉄筋分析",
            "POST /search-location": "鉄筋記載箇所調査",
            "GET /health": "ヘルスチェック"
        }
    }

@app.get("/health")
async def health_check():
    """ヘルスチェックエンドポイント"""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.post("/upload-pdf", response_model=PDFUploadResponse)
async def upload_pdf(file: UploadFile = File(...)):
    """PDFファイルをアップロードする"""
    try:
        # ファイル形式をチェック
        if not file.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="PDFファイルのみアップロード可能です")
        
        # ファイルサイズをチェック（50MB制限）
        file_size = 0
        content = await file.read()
        file_size = len(content)
        
        if file_size > 50 * 1024 * 1024:  # 50MB
            raise HTTPException(status_code=400, detail="ファイルサイズは50MB以下にしてください")
        
        # ファイル名を安全にする
        safe_filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{file.filename}"
        file_path = os.path.join(UPLOAD_DIR, safe_filename)
        
        # ファイルを保存
        with open(file_path, "wb") as f:
            f.write(content)
        
        return PDFUploadResponse(
            status="success",
            message=f"PDFファイル '{file.filename}' が正常にアップロードされました",
            filename=safe_filename,
            file_size=file_size
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ファイルアップロード中にエラーが発生しました: {str(e)}")

@app.get("/pdf-files", response_model=PDFListResponse)
async def list_pdf_files():
    """アップロードされたPDFファイルのリストを取得"""
    try:
        files = get_uploaded_files()
        return PDFListResponse(
            status="success",
            files=files,
            current_file=current_pdf_file
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ファイルリスト取得中にエラーが発生しました: {str(e)}")

@app.post("/select-pdf")
async def select_pdf(request: dict):
    """分析に使用するPDFファイルを選択"""
    try:
        filename = request.get("filename")
        if not filename:
            raise HTTPException(status_code=400, detail="ファイル名が指定されていません")
        
        # ファイルパスを決定
        if filename == "prototypingcamp.pdf":
            file_path = "prototypingcamp.pdf"
        else:
            file_path = os.path.join(UPLOAD_DIR, filename)
        
        # ファイルの存在確認
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="指定されたファイルが見つかりません")
        
        # 現在のPDFファイルを設定
        set_current_pdf(file_path)
        
        return {
            "status": "success",
            "message": f"分析対象PDFを '{filename}' に変更しました",
            "current_file": filename
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF選択中にエラーが発生しました: {str(e)}")

@app.delete("/pdf-files/{filename}")
async def delete_pdf_file(filename: str):
    """アップロードされたPDFファイルを削除"""
    try:
        # デフォルトファイルは削除不可
        if filename == "prototypingcamp.pdf":
            raise HTTPException(status_code=400, detail="デフォルトファイルは削除できません")
        
        file_path = os.path.join(UPLOAD_DIR, filename)
        
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="指定されたファイルが見つかりません")
        
        # 現在選択中のファイルを削除しようとした場合はデフォルトに戻す
        if current_pdf_file == file_path:
            set_current_pdf("prototypingcamp.pdf")
        
        # ファイルを削除
        os.remove(file_path)
        
        return {
            "status": "success",
            "message": f"ファイル '{filename}' を削除しました"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ファイル削除中にエラーが発生しました: {str(e)}")

@app.post("/search-location", response_model=LocationSearchResponse)
async def search_part_location(request: LocationSearchRequest):
    """指定された鉄筋符号の記載箇所を詳細に調査する"""
    try:
        if not request.part_number:
            raise HTTPException(status_code=400, detail="鉄筋符号が指定されていません")
        
        analyzer = get_analyzer()
        analyzer.logger.info(f"API経由で鉄筋記載箇所調査を開始します: {request.part_number}")
        
        result = analyzer.search_part_location(request.part_number)
        
        # レスポンスの内容を抽出
        if 'output' in result and 'message' in result['output']:
            content = result['output']['message']['content']
            if content and len(content) > 0 and 'text' in content[0]:
                return LocationSearchResponse(
                    status="success",
                    part_number=request.part_number,
                    search_result=content[0]['text']
                )
            else:
                return LocationSearchResponse(
                    status="error",
                    part_number=request.part_number,
                    error="調査結果のテキストが取得できませんでした"
                )
        else:
            return LocationSearchResponse(
                status="error",
                part_number=request.part_number,
                error="予期しない応答形式です"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"記載箇所調査中にエラーが発生しました: {str(e)}")

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_all_parts():
    """P1からP12まで全ての鉄筋を分析する"""
    try:
        analyzer = get_analyzer()
        analyzer.logger.info("API経由で全鉄筋分析を開始します")
        
        results = analyzer.analyze_all_parts()
        
        # 結果をファイルに保存
        result_filename = save_results_to_file(results)
        
        # エラーがあった鉄筋をチェック
        error_parts = [part for part, result in results.items() if "error" in result]
        
        if error_parts:
            return AnalysisResponse(
                status="partial_success",
                message=f"分析完了。エラーが発生した鉄筋: {', '.join(error_parts)}",
                results=results,
                log_file=analyzer.log_file,
                result_file=result_filename
            )
        else:
            return AnalysisResponse(
                status="success",
                message="全ての鉄筋の分析が正常に完了しました",
                results=results,
                log_file=analyzer.log_file,
                result_file=result_filename
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"分析中にエラーが発生しました: {str(e)}")

@app.post("/analyze/parts", response_model=AnalysisResponse)
async def analyze_specific_parts(request: AnalysisRequest):
    """指定された鉄筋番号のリストを分析する"""
    try:
        if not request.part_numbers:
            raise HTTPException(status_code=400, detail="part_numbersが指定されていません")
        
        analyzer = get_analyzer()
        analyzer.logger.info(f"API経由で指定鉄筋分析を開始します: {request.part_numbers}")
        
        results = {}
        for part_number in request.part_numbers:
            try:
                result = analyzer.analyze_pdf_part(part_number)
                results[part_number] = result
            except Exception as e:
                results[part_number] = {"error": str(e)}
        
        # 結果をファイルに保存
        result_filename = save_results_to_file(results)
        
        # エラーがあった鉄筋をチェック
        error_parts = [part for part, result in results.items() if "error" in result]
        
        if error_parts:
            return AnalysisResponse(
                status="partial_success",
                message=f"分析完了。エラーが発生した鉄筋: {', '.join(error_parts)}",
                results=results,
                log_file=analyzer.log_file,
                result_file=result_filename
            )
        else:
            return AnalysisResponse(
                status="success",
                message="指定された全ての鉄筋の分析が正常に完了しました",
                results=results,
                log_file=analyzer.log_file,
                result_file=result_filename
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"分析中にエラーが発生しました: {str(e)}")

@app.get("/analyze/{part_number}", response_model=PartAnalysisResponse)
async def analyze_single_part(part_number: str):
    """単一の鉄筋を分析する"""
    try:
        analyzer = get_analyzer()
        analyzer.logger.info(f"API経由で単一鉄筋分析を開始します: {part_number}")
        
        result = analyzer.analyze_pdf_part(part_number)
        
        # レスポンスの内容を抽出
        if 'output' in result and 'message' in result['output']:
            content = result['output']['message']['content']
            if content and len(content) > 0 and 'text' in content[0]:
                return PartAnalysisResponse(
                    status="success",
                    part_number=part_number,
                    analysis_text=content[0]['text']
                )
            else:
                return PartAnalysisResponse(
                    status="error",
                    part_number=part_number,
                    error="分析結果のテキストが取得できませんでした"
                )
        else:
            return PartAnalysisResponse(
                status="error",
                part_number=part_number,
                error="予期しない応答形式です"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"分析中にエラーが発生しました: {str(e)}")

def main():
    """
    メイン実行関数 - API Serverを起動
    """
    print("鉄筋図面分析APIサーバーを起動しています...")
    print("API仕様書: http://localhost:8000/docs")
    print("API情報: http://localhost:8000/")
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )

if __name__ == "__main__":
    main()
