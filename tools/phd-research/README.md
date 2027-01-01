# 博士研究計畫助手

網址：<https://imacipadtw-lang.github.io/123456/tools/phd-research/>（手機、iPad、電腦都可以開）

也可以下載 `index.html`，用電腦的 Chrome 或 Edge 開啟，不用安裝。查論文時需要網路。

| 分頁 | 做什麼 | 資料來源 |
|---|---|---|
| 論文 | 用中文題目找國際論文，可只看 SSCI 教育期刊、免費全文、有臺灣學者的論文 | OpenAlex、ERIC、Crossref、Semantic Scholar、DOAJ |
| 趨勢 | 每年篇數、研究缺口、主要期刊 | OpenAlex |
| 文獻 | 收藏、筆記、APA 第 7 版、RIS 匯出、撤稿檢查 | Crossref、OpenAlex |
| 計畫 | 14 段研究計畫，下載 Word，或複製給 Claude 審查 | 自己輸入 |
| 數據 | 國際教育比較、臺灣學校隨機抽樣 | UNESCO、世界銀行、教育部學校名錄 |
| 教學 | 單字、真人發音、例句、相關書籍 | Free Dictionary API、Wikimedia Commons、Tatoeba、Open Library、萌典 |
| 設定 | 免費金鑰、備份還原、連線測試、授權說明 | |

## 要知道的事

- 文獻、筆記、計畫、金鑰只存在使用者自己的瀏覽器，不會上傳。這個檔案裡沒有任何金鑰或個人資料。
- OpenAlex 沒有金鑰時，每天約 100 次搜尋，同一個網路共用；免費金鑰約 1,000 次。
- SSCI 標籤是 2027-01-01 用第三方網站 wos-journal.info 逐本核對的 40 本期刊，ISSN 另與 OpenAlex、Crossref 核對。正式投稿前請查 Clarivate 官方清單。
- 學校名錄是教育部 115 學年度資料（政府資料開放授權條款第 1 版），存在檔案裡，不會自動更新。新學年要更新時，重新下載 `https://stats.moe.gov.tw/files/school/115/e1_new.csv` 和 `https://stats.moe.gov.tw/files/opendata/j1_new.csv`，換掉 `index.html` 裡 `/*SCHOOLS*/` 到 `/*END*/` 之間的資料。
- OpenAlex 的查詢每個概念用一個篩選條件、以 `|` 表示「或」。改用 OR/AND 超過 5 個會被限速。

這個頁面和 `english-quest/` 的遊戲無關。2027-01-01 起只有這一頁發布在 GitHub Pages（設定在 `.github/workflows/pages.yml`），遊戲維持下架。
網址版和下載版的資料分開存放；要搬過去，請用「設定」裡的備份和還原。
