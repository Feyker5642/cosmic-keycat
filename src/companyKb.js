// KeyCat 企業右鍵查庫示範引擎（純本機去敏資料，示範 Chrome 擴充如何讓員工「反白按右鍵」查公司規範與踩坑先例）。
// 由 main.js 的「企業右鍵查庫」分頁呼叫；零外部連線，命中必附檔名與頁碼，查無依據則明確拒答不腦補。
// 擴充到真實企業時，僅需把 lookupCompanyKb 改為呼叫帶 SSO 權限的內網 RAG / MCP 端點。

export const COMPANY_KB = [
  {
    id: "ISMS-P-014",
    docName: "ISMS-P-014 系統變更與權限回收程序",
    page: "第 6 頁 · §4.2",
    category: "資安規範",
    keywords: ["ISMS-P-014", "變更", "臨時權限", "正式站", "權限回收", "切換"],
    summary: "所有正式環境切換須於核准維護時段執行，並將「收回臨時高權限帳號」列為結案必檢項目。",
    plainExplain: "白話說：改正式站不是跑通就下班，一定要留切換紀錄，且把臨時開的權限關掉才算結案。",
    boundary: "條文是否適用特定緊急修補，仍須回查原件第 6 頁核決權限表。",
  },
  {
    id: "ISMS-P-022",
    docName: "ISMS-P-022 生成式 AI 使用與去敏指引",
    page: "第 3 頁 · §2.1",
    category: "AI 治理",
    keywords: ["ISMS-P-022", "外部 AI", "ChatGPT", "去敏", "金鑰", "個資", "內網 IP"],
    summary: "未經核准之外部雲端模型禁止輸入公司名稱、客戶資料、內網位址、帳密金鑰與原始系統日誌。",
    plainExplain: "白話說：要把問題拿去問外部 AI，先用 KeyCat 把金鑰、內網 IP 跟客戶名換成代號；含敏感原始檔改走公司內網模型。",
    boundary: "高機敏專案另有專案保密協議者，從嚴適用。",
  },
  {
    id: "SIEM-4719",
    docName: "技術踩坑卡 P07 · SIEM 4719 稽核原則異動",
    page: "坑卡 #P07",
    category: "技術排錯",
    keywords: ["4719", "SIEM", "稽核原則", "GPO", "例行告警", "群組原則"],
    summary: "Event ID 4719 頻繁觸發多為 AD 群組原則（GPO）例行套用所致，排查須先核對主體帳號與 GPO 套用時程。",
    plainExplain: "白話說：一直跳 4719 告警不一定被入侵，先看是不是網域例行套用；但若是「清除安全日誌（Event 1102）」則不可套用此卡忽略！",
    boundary: "不適用於安全日誌遭清除或非排程時段之異常帳號異動。",
  },
  {
    id: "PITFALL-P01",
    docName: "技術踩坑卡 P01 · 分片查詢靜默回 0 筆",
    page: "坑卡 #P01",
    category: "技術排錯",
    keywords: ["0 筆", "靜默失敗", "分片", "OpenSearch", "日報", "查詢成功"],
    summary: "底層分片查詢全數失敗時，外層介面可能仍回傳 HTTP 200 與 0 筆資料，造成「今日無異常」假象。",
    plainExplain: "白話說：查詢回 0 筆不能直接當沒事！必須檢查分片失敗數，全失敗就中止報表、部分失敗要掛告警。",
    boundary: "實務上應另以已知有事件的歷史區間做回歸抽查。",
  },
  {
    id: "DELIVERY-D4",
    docName: "交付先例 D4 · 每日監控日報格式",
    page: "先例 #D4",
    category: "交付規範",
    keywords: ["日報", "網頁連結", "白夜統計", "信內摘要", "寄信", "D4"],
    summary: "每日監控日報須於信件內文直接呈現人員／白夜班摘要統計，不可只貼查詢網頁連結；原始明細連結置於信尾。",
    plainExplain: "白話說：主管開信就要直接看到重點數字，不要逼對方再點開另一個系統查；詳細資料放信尾當回查入口就好。",
    boundary: "僅規範例行日報；專案分析長報告依專案格式另計。",
  },
  {
    id: "DELIVERY-E4",
    docName: "交付先例 E4 · 上線與排程分開驗收",
    page: "先例 #E4",
    category: "交付規範",
    keywords: ["E4", "容器健康", "排程", "驗收", "上線", "首封正式信"],
    summary: "「服務已部署且容器健康」不等於「排程任務已驗證」；自動寄信與排程須待首封正式信實收並核對時間與內容後始得結案。",
    plainExplain: "白話說：部署成功、乾跑正常只能報到部署完成；排程一定要等明天早上真的收到信、核對數字對上才算驗完。",
    boundary: "改版後不可拿前一版的寄送紀錄替新版背書。",
  },
];

export const MOCK_INTRANET_SNIPPETS = [
  {
    id: "iso",
    badge: "ISO 稽核通知",
    text: "本週五維護窗口將進行官網切換，請承辦人依 ISMS-P-014 確認切換清單與臨時權限回收，並留意 ISMS-P-022 規定，勿將原始日誌與內網 IP 貼入外部 AI。",
  },
  {
    id: "ops",
    badge: "監控排錯工單",
    text: "昨晚 SIEM 連續跳出 4719 稽核原則例行告警；另今日監控日報查詢成功但回報 0 筆，且新版排程僅確認容器健康尚未收到首封正式信。",
  },
  {
    id: "unknown",
    badge: "不在知識庫的測題",
    text: "下週部門尾牙抽獎的餐廳訂位與菜單預算表要找哪一家廠商報價？",
  },
];

export function lookupCompanyKb(query, customEntries = []) {
  const q = String(query ?? "").trim();
  if (!q) return { matched: false, query: "", hits: [], note: "請先反白一段文字或點上方快捷測題。" };

  const pool = Array.isArray(customEntries) && customEntries.length > 0
    ? [...customEntries, ...COMPANY_KB]
    : COMPANY_KB;

  const lower = q.toLowerCase();
  const scored = pool.map((doc) => {
    const matchedKeywords = doc.keywords.filter((kw) => lower.includes(kw.toLowerCase()));
    return { doc, matchedKeywords, score: matchedKeywords.length };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      matched: false,
      query: q,
      hits: [],
      note: "本機公司規範與踩坑庫查無對應條文——依規則明確拒答，不代猜外部答案。",
    };
  }

  return {
    matched: true,
    query: q,
    hits: scored.slice(0, 3).map((item) => ({
      ...item.doc,
      matchedKeywords: item.matchedKeywords,
    })),
    note: `命中 ${scored.length} 份內部原件（顯示前 ${Math.min(3, scored.length)} 筆），每條皆附來源頁碼與邊界。`,
  };
}
