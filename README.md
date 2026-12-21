# ai-yurume-talk

ポッドキャスト「AIゆるめトーク」のサイト。`episodes/` の Markdown から静的なHTMLを作る。 https://ai-yurume-talk.binnmti.net

```
npm test
npm run build                            # site/ にできる
python -m http.server 8080 -d site       # http://localhost:8080/ で見る
```

`master` に push すると、テストのあと公開される（`.github/workflows/deploy.yml`）。手元から公開するなら `pwsh deploy.ps1`（commit していない変更も出る）。初回だけ、先に `infra/` で `terraform apply` する（`subscription_id` を渡す）。

- 回を足す: `episodes/N.md` を置く（`episodes/1.md` と同じ形）。`date` は公開日時、`recorded` は収録日、`recording` は収録方法（`通話録音` か `別録り`）で、収録日の横に出る。`badge` を書くとサイトの右上に札が付く（RSSには出ない）。`image` は各回の絵（1200×630、`public/images/`）で、リンクを貼ったときの画像にもなる。`guid` は省くとページのURLになる。公開したあとは変えない（変えると聴く人に二重に届く）
- 番組の説明と配信先: `show.json`。`url` のないサービスは「準備中」と出る
- 見た目: `public/style.css`。配色と吹き出しはカバー画像に合わせている
- 音声の加工: `pwsh process-audio.ps1 -In <録った音声> -Out N.m4a`。0.7秒を超える間を0.7秒に縮め、音量を -16 LUFS にそろえる。切った場所は `N.m4a.cuts.txt` に出る
- 音声: `az storage blob upload --account-name aiyurumetalk --auth-mode key -c audio -n N.m4a -f <ファイル> --content-type audio/mp4`
- 聴かれ方: `pwsh stats.ps1 -Days 30`。回ごとのダウンロード数とページの閲覧数が出る。Spotifyのアプリでの再生は含まない場合があるので、Spotifyの管理画面も見る
- 拍手: 1人1回につき10まで（`public/claps.js` と `api/claps.js`）。数はストレージの `claps` テーブルに入る。手元で動かすには Azurite に `claps` テーブルを作り、`npm ci --prefix api` のあと `npx swa start site --api-location api`
