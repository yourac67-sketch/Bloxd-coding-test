# Bloxd Code Lab

Bloxd.io の World Code / コードブロック向け JavaScript をブラウザーで静的チェックするサイトです。

## 機能
- JavaScript構文チェック（入力したコードは実行しません）
- Bloxdy公式 API Reference と Callbacks の名前照合
- OpenAI APIを使ったコードレビューと修正案の作成
- 修正案を確認してからエディターに適用
- JavaScriptファイルの読み込み・コピー・ダウンロード
- スマートフォン・タブレット対応

## GitHub Pagesで公開
1. このリポジトリの Settings → Pages を開きます。
2. Build and deployment で Deploy from a branch を選びます。
3. Branch は main、Folder は / (root) を指定して Save を押します。
4. 表示されたPages URLを開きます。

## AI接続
AI機能にはOpenAI APIキーが必要です。サイトの「AI接続」にキーを入力し「APIキーを確認」を押してください。モデル名は入力欄から変更できます。API利用料が発生する場合があります。

セキュリティ上の注意：この静的サイトはキーをGitHubやlocalStorageには保存せず、タブ内のメモリでのみ保持し、再読み込みすると消去します。ただし、ブラウザーからOpenAIへ直接送信する方式なので、開発者ツールや通信内容からキーを確認できる場合があります。自分専用の一時的なキーだけを使ってください。API利用料がかかる場合があるため、未成年の利用者は保護者と確認してください。一般公開サービスとして安全に運用するには、サーバー側でキーを管理するバックエンドが必要です。

## テストの限界
このツールはJavaScript構文とAPI名をチェックします。Bloxdのゲームサーバーを再現するものではなく、ゲーム内の権限、引数の正しさ、実動作、負荷、アップデートとの互換性を保証しません。最終確認はBloxdのWorld Codeで行い、Code EditorのConsoleも確認してください。

## 参照
- Bloxd公式ドキュメント: https://bloxd.io/docs
- Bloxdy Code API: https://github.com/Bloxdy/code-api
- OpenAI Responses API: https://developers.openai.com/api/reference/resources/responses/methods/create
