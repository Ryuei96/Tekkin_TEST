# 鉄筋図面分析システム フロントエンド

このプロジェクトは、鉄筋図面分析APIのフロントエンドアプリケーションです。React + TypeScript + Viteで構築されています。

## 機能

- **全部品分析**: P1からP12まで全ての部品を一括分析
- **選択部品分析**: 指定した部品のみを分析
- **リアルタイム結果表示**: 分析結果をリアルタイムで表示
- **API接続状態監視**: バックエンドAPIの接続状態を監視

## 開発環境のセットアップ

### 前提条件

- Node.js (v18以上)
- npm または yarn
- バックエンドAPI（FastAPI）が起動していること（http://localhost:8000）

### インストール

```bash
npm install
```

### 開発サーバーの起動

```bash
npm run dev
```

アプリケーションは http://localhost:5173 で起動します。

### ビルド

```bash
npm run build
```

### プレビュー

```bash
npm run preview
```

## プロジェクト構造

```
src/
├── api/
│   └── client.ts          # APIクライアント
├── components/
│   ├── AnalysisResults.tsx # 分析結果表示
│   ├── PartSelector.tsx    # 部品選択
│   └── StatusIndicator.tsx # ステータス表示
├── types/
│   └── index.ts           # 型定義
├── App.tsx                # メインアプリケーション
├── App.css                # スタイル
└── main.tsx               # エントリーポイント
```

## API連携

フロントエンドは以下のAPIエンドポイントと連携します：

- `GET /health` - ヘルスチェック
- `GET /api` - API情報取得
- `POST /analyze` - 全部品分析
- `POST /analyze/parts` - 指定部品分析
- `GET /analyze/{part_number}` - 単一部品分析

## 使用方法

1. **API接続確認**: 画面右上のステータスインジケーターでAPI接続状態を確認
2. **分析モード選択**: 「全部品分析」または「選択部品分析」を選択
3. **部品選択**（選択部品分析の場合）: 分析したい部品（P1-P12）を選択
4. **分析実行**: 「分析」ボタンをクリックして分析を開始
5. **結果確認**: 分析結果が画面右側に表示されます

## 技術スタック

- **React 19**: UIライブラリ
- **TypeScript**: 型安全性
- **Vite**: ビルドツール
- **Axios**: HTTP クライアント
- **CSS**: スタイリング（CSS Modules不使用）

## 開発時の注意事項

- バックエンドAPIが http://localhost:8000 で起動している必要があります
- プロキシ設定により `/api` パスがバックエンドにリダイレクトされます
- 分析処理は時間がかかる場合があるため、タイムアウトを60秒に設定しています