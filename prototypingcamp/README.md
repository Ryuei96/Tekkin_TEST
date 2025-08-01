# PDF分析APIサーバー

BedrockのConverse APIを使用してPDFファイルを分析するRESTful APIサーバーです。

## セットアップ

### 1. 依存関係のインストール

```bash
pip install -r requirements.txt
```

### 2. AWS認証情報の設定

AWS CLIまたは環境変数でAWS認証情報を設定してください：

```bash
# AWS CLIを使用する場合
aws configure

# または環境変数を使用する場合
export AWS_ACCESS_KEY_ID=your_access_key
export AWS_SECRET_ACCESS_KEY=your_secret_key
export AWS_DEFAULT_REGION=us-east-1
```

### 3. PDFファイルの配置

分析対象のPDFファイル `prototypingcamp.pdf` を同じディレクトリに配置してください。

## サーバーの起動

### ローカル開発環境

```bash
python main.py
```

サーバーは `http://localhost:8000` で起動します。

### デプロイ

#### Renderへのデプロイ手順

1. **準備**
   - GitHubにリポジトリをプッシュ
   - AWS Bedrock用のアクセスキーを用意

2. **バックエンドデプロイ**
   - Renderでアカウント作成
   - 「Web Service」を選択
   - GitHubリポジトリと連携
   - 環境変数に`AWS_ACCESS_KEY_ID`と`AWS_SECRET_ACCESS_KEY`を設定
   - ビルドコマンド: `pip install -r requirements.txt`
   - 開始コマンド: `uvicorn main:app --host 0.0.0.0 --port $PORT`

3. **フロントエンドデプロイ**
   - Renderの「Static Site」を選択
   - フロントエンドの環境変数`VITE_API_URL`にバックエンドのURLを設定
   - ビルドコマンド: `npm install && npm run build`
   - 公開ディレクトリ: `dist`

## API仕様

### エンドポイント一覧

- `GET /` - API情報
- `GET /health` - ヘルスチェック
- `POST /analyze` - 全部品分析（P1-P12）
- `POST /analyze/parts` - 指定部品分析
- `GET /analyze/{part_number}` - 単一部品分析

### 使用例

#### 1. API情報の取得

```bash
curl http://localhost:8000/
```

#### 2. ヘルスチェック

```bash
curl http://localhost:8000/health
```

#### 3. 全部品分析（P1-P12）

```bash
curl -X POST http://localhost:8000/analyze
```

#### 4. 指定部品分析

```bash
curl -X POST http://localhost:8000/analyze/parts \
  -H "Content-Type: application/json" \
  -d '{"part_numbers": ["P1", "P2", "P3"]}'
```

#### 5. 単一部品分析

```bash
curl http://localhost:8000/analyze/P1
```

## レスポンス形式

### 全部品分析・指定部品分析のレスポンス

```json
{
  "status": "success",
  "message": "全ての部品の分析が正常に完了しました",
  "results": {
    "P1": {
      "analysis_text": "分析結果のテキスト...",
      "timestamp": "2025-01-08T12:00:00"
    }
  },
  "log_file": "pdf_analysis_api_20250108_120000.log",
  "result_file": "analysis_results_20250108_120000.json"
}
```

### 単一部品分析のレスポンス

```json
{
  "status": "success",
  "part_number": "P1",
  "analysis_text": "分析結果のテキスト..."
}
```

## API仕様書

サーバー起動後、以下のURLでSwagger UIによるAPI仕様書を確認できます：

http://localhost:8000/docs

## ログとファイル出力

- 分析ログ: `pdf_analysis_api_YYYYMMDD_HHMMSS.log`
- 分析結果JSON: `analysis_results_YYYYMMDD_HHMMSS.json`

## エラーハンドリング

APIは適切なHTTPステータスコードとエラーメッセージを返します：

- `400 Bad Request` - 無効なリクエストパラメータ
- `500 Internal Server Error` - サーバー内部エラー

## 注意事項

- PDFファイル `prototypingcamp.pdf` が同じディレクトリに存在することを確認してください
- AWS Bedrockの利用料金が発生します
- 部品番号はP1からP12の範囲で指定してください