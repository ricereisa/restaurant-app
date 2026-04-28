# 注文管理アプリ

実家の飲食店向け、スマホで注文を取るためのプロトタイプ。

## 必要なもの

- Node.js 18 以上（インストール確認: `node -v`）
  - 入っていない場合は https://nodejs.org/ja から「LTS」版をインストール

## 起動手順

ターミナルで以下を実行：

```bash
cd restaurant-app      # このフォルダに移動
npm install            # 初回のみ。依存パッケージを取得（数分）
npm run dev            # 開発サーバー起動
```

起動後、ターミナルに表示される URL（例: `http://localhost:5173/`）を Chrome / Safari で開く。

同じ Wi-Fi に繋がったスマホからアクセスしたい場合は、ターミナルに表示される **Network** の URL（例: `http://192.168.x.x:5173/`）にスマホからアクセスする。

停止は `Ctrl + C`。

## 本番ビルド

```bash
npm run build          # dist/ に静的ファイルを出力
npm run preview        # ビルド結果を確認
```

`dist/` を社内 PC や VPS、Vercel / Netlify などに置けばそのまま公開可。

## 注意事項

- データはブラウザ内メモリのみで保持されるプロトタイプです。タブをリロードすると消えます。
- 実運用ではバックエンド（DB / API）の接続、複数端末同期、認証の追加が必要です。

## ディレクトリ構成

```
restaurant-app/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx                # エントリポイント
    ├── index.css               # Tailwind読み込み
    └── RestaurantOrderApp.jsx  # アプリ本体
```
