# ai-yurume-talk

ポッドキャスト「AIゆるめトーク」のサイト。`episodes/` の Markdown から静的なHTMLを作る。

```
npm test
npm run build                            # site/ にできる
python -m http.server 8080 -d site       # http://localhost:8080/ で見る
```

- 回を足す: `episodes/N.md` を置く（`episodes/1.md` と同じ形）
- 番組の説明と配信先: `show.json`。`url` のないサービスは「準備中」と出る
- 見た目: `public/style.css`。配色と吹き出しはカバー画像に合わせている
