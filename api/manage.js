// 管理画面の数字。入れる人は staticwebapp.config.json で絞っているが、ここでも確かめる
export const isAdmin = header => {
  try {
    const { userRoles } = JSON.parse(Buffer.from(header ?? '', 'base64').toString());
    return Array.isArray(userRoles) && userRoles.includes('admin');
  } catch {
    return false;
  }
};

export const periods = [7, 30, 90];

// 日付は日本時間で区切る
const day = 'format_datetime(bin(TimeGenerated + 9h, 1d), "yyyy-MM-dd")';

export const queries = {
  // アプリは1回の再生で音声を何度にも分けて取る。同じ日・同じ端末は1回と数え、1MB（約1分）に満たないものは除く（stats.ps1 と同じ）
  downloads: `StorageBlobLogs
| where OperationName == "GetBlob" and StatusCode in ("200", "206")
| extend ip = tostring(split(CallerIpAddress, ":")[0]), episode = toint(extract(@"^(\\d+)\\.", 1, tostring(split(ObjectKey, "/")[-1])))
| summarize bytes = sum(ResponseBodySize) by day = ${day}, episode, ip, UserAgentHeader
| where bytes >= 1000000 and isnotnull(episode)
| summarize count() by day, episode`,
  // 管理画面を見た分は数えない
  views: `AppPageViews
| extend path = tostring(parse_url(Url).Path)
| extend path = iff(isempty(path), "/", path)
| where path !startswith "/admin"
| summarize count() by day = ${day}, path`,
  // player.js が送る。progress は 0（再生を始めた）と、実際に聴いた長さの 25 / 50 / 75 / 100%
  listens: `AppEvents
| where Name == "listen"
| summarize count() by day = ${day}, episode = toint(Properties.episode), progress = toint(Properties.progress)`,
};

export const marks = [0, 25, 50, 75, 100];

// 問い合わせの結果を、回ごと・日ごと・ページごとにまとめる
export function summarize({ downloads, views, listens, claps }) {
  const episodes = {};
  const episode = number => episodes[number] ??= { downloads: 0, views: 0, listens: Object.fromEntries(marks.map(mark => [mark, 0])), claps: 0, clappers: 0 };
  const daily = {};
  const date = day => daily[day] ??= { downloads: 0, views: 0, plays: 0 };
  const pages = {};

  for (const [day, number, count] of downloads) {
    episode(number).downloads += count;
    date(day).downloads += count;
  }
  for (const [day, path, count] of views) {
    const number = path.match(/^\/(\d+)\/$/)?.[1];
    if (number) episode(Number(number)).views += count;
    date(day).views += count;
    pages[path] = (pages[path] ?? 0) + count;
  }
  for (const [day, number, progress, count] of listens) {
    if (!marks.includes(progress)) continue;
    episode(number).listens[progress] += count;
    if (progress === 0) date(day).plays += count;
  }
  for (const { partitionKey, count } of claps) {
    episode(Number(partitionKey)).claps += count;
    episode(Number(partitionKey)).clappers++;
  }

  return {
    episodes: Object.entries(episodes).map(([number, row]) => ({ episode: Number(number), ...row })).sort((a, b) => b.episode - a.episode),
    daily: Object.entries(daily).map(([day, row]) => ({ day, ...row })).sort((a, b) => b.day.localeCompare(a.day)),
    pages: Object.entries(pages).map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views),
  };
}

// 本番はサービスプリンシパル（ワークスペースを読むだけ）で入る。手元では LOGS_TOKEN に自分のトークンを渡す
let cached;
async function token() {
  if (process.env.LOGS_TOKEN) return process.env.LOGS_TOKEN;
  if (cached?.expires > Date.now()) return cached.value;
  const response = await fetch(`https://login.microsoftonline.com/${process.env.LOGS_TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.LOGS_CLIENT_ID,
      client_secret: process.env.LOGS_CLIENT_SECRET,
      scope: 'https://api.loganalytics.io/.default',
    }),
  });
  if (!response.ok) throw new Error(`token: ${response.status}`);
  const { access_token, expires_in } = await response.json();
  cached = { value: access_token, expires: Date.now() + (expires_in - 300) * 1000 };
  return access_token;
}

export async function query(text, days) {
  const response = await fetch(`https://api.loganalytics.io/v1/workspaces/${process.env.LOGS_WORKSPACE_ID}/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: text, timespan: `P${days}D` }),
  });
  if (!response.ok) throw new Error(`query: ${response.status} ${await response.text()}`);
  return (await response.json()).tables[0].rows;
}
