# 弓道 昇段・称号審査 学科問題 Q&A 集

🔗 **公開サイト / Live site: https://bernardw.github.io/kyudo_shinsa/**

弓道の昇段審査・称号審査の**学科試験問題（筆記）**を、段位・称号ごとに収集・整理したもの。日本語・英語の言語切替、段位・タグ・出典での絞り込み、検索に対応（モバイル対応）。

## ディレクトリ構成

```
raw/        … クロールした元データ。1ファイル＝1サイトの1記事。
            ファイル名に出典プレフィックス（kyudomemo- / rkyudo- / ameblo- / hajiyumi- / chiebukuro-）。
            同じ設問でもサイトごとに別ファイルになっている。
compiled/   … raw を整理した最終版。1ファイル＝1設問。
            同じ設問を統合し、解答を出典別（### 出典: ...）にまとめた。
```

`raw/` と `compiled/` は同じ段位フォルダ構成を持つ：
`初段 / 二段 / 三段 / 四段 / 五段 / 六段 / 錬士 / 教士 / 共通`
（`共通` = 段位が特定されない基礎・体配・審査全般の問題）

## compiled の作り方（dedup & merge）

`raw/` 内で同一の設問が複数サイトに存在する場合（例：`ameblo-03-詰合い伸合い`・`kyudomemo-14-詰合い伸合い`・`hajiyumi-03-詰合い伸合い` はすべて同じ設問）、それらを意味で判定して **1つの設問ファイルに統合**。各サイトの解答は `### 出典: <サイト名>` の節として併記し、参考リンクをすべて保持。

### ファイル数

| フォルダ | raw | compiled | 主な統合 |
|---------|-----|----------|---------|
| 初段 | 4  | 4  | 射法八節を2出典で統合、rkyudo-38を2設問に分割 |
| 二段 | 8  | 8  | 重複なし |
| 三段 | 13 | 10 | 大三/取り矢/巻藁/基本体型 を各2出典で統合 |
| 四段 | 18 | 14 | 射法射技の基本/大三/五重十文字/失の処理 を統合、読み上げ資料1 |
| 五段 | 38 | 16 | 3〜4サイトにまたがる設問を多数統合（最大の効果） |
| 六段 | 11 | 12 | 単一出典・重複なし |
| 錬士 | 8  | 8  | 単一出典・重複なし（位取りは資料） |
| 教士 | 2  | 1  | 解説＋論文例を1設問に統合 |
| 共通 | 22 | 21 | 残身、五重/三重十文字 を統合 |
| **計** | **125** | **89** | |

## compiled ファイル形式

```
# 【<段位/称号>審査】<設問の代表表現>

## 質問
<最も明確な設問文。サイトで表現が異なる場合は（別表現: ...）を併記>

## 解答

### 出典: <サイト名>
<そのサイトの解答全文（詳しい順に並べる）>

### 出典: <別サイト>
<別サイトの解答全文>

## 出典・参考リンク
- <サイト名>: <URL>
```

## ウェブサイト / Website

リポジトリ直下に静的サイト一式（`index.html` / `app.css` / `app.js` / `data.js`）。
日本語・英語の言語切替、段位・タグ・出典での絞り込み、検索、モバイル対応。

- データは `files/ja` と `files/en` から **`build.py`** で `data.js` に生成（全内容を埋め込み → `fetch` 不要、`file://` でも動作）。
- 元データを編集したら再生成： `python3 build.py`
- ローカル確認： `python3 -m http.server 8123` → http://localhost:8123
- **デプロイ（now / Vercel）**: リポジトリ直下で `vercel`（または `now`）を実行するだけ。`index.html` がルートにあるためゼロコンフィグで配信されます。

A self-contained static site lives at the repo root. Language switch (JA/EN), filter by dan / tag / source, full-text search, responsive for mobile. Regenerate `data.js` with `python3 build.py` after editing the markdown. Deploy by running `vercel` / `now` at the repo root (zero-config — `index.html` is the entry).

## 出典サイト

| プレフィックス | サイト |
|--------------|-------|
| `kyudomemo`  | https://kyudomemo.blog.jp/ （段位別カテゴリ） |
| `rkyudo`     | https://rkyudo-riron.com/ （昇段審査問題解答集） |
| `hajiyumi`   | https://hajiyumi.com/5dan-gakka （五段学科） |
| `ameblo`     | https://ameblo.jp/lm016829/ （五段 A群/B群） |
| `chiebukuro` | https://detail.chiebukuro.yahoo.co.jp/ （参段 質問） |

## 注意事項

- `*-位取り*`（五段・錬士）と `*読み上げアプリ用*`（四段・五段）は設問ではなく資料／インデックス。compiled では `※ 設問ではなく資料` と明記、または重複インデックスは除外。
- 解答の典拠は多くが『弓道教本 第一巻〜第四巻』。ページ番号は元記事に記載がある場合のみ転記。
- 教士は段位ではなく称号審査で、設問は論文（論述）形式。
- `xn--fhq00nizj6m5cga299h.com`（技術解説ページ）は学科問題を含まないため未収録。
