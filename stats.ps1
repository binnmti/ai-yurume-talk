# 回ごとのダウンロード数と、ページごとの閲覧数を出す（例: pwsh stats.ps1 -Days 7。記録は90日まで）
param([int]$Days = 30)
$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot

$workspace = terraform -chdir=infra output -raw workspace_id
$token = az account get-access-token --resource https://api.loganalytics.io --query accessToken -o tsv

function Show-Query($title, $query) {
    $result = Invoke-RestMethod "https://api.loganalytics.io/v1/workspaces/$workspace/query" -Method Post `
        -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" `
        -Body (@{ query = $query; timespan = "P${Days}D" } | ConvertTo-Json)
    $table = $result.tables[0]
    "`n$title（過去${Days}日）"
    $table.rows | ForEach-Object { "{0,6}  {1}" -f $_[1], $_[0] }
}

# アプリは1回の再生で音声を何度にも分けて取る。同じ日・同じ端末は1回と数え、1MB（約1分）に満たないものは除く
Show-Query "音声のダウンロード" @"
StorageBlobLogs
| where OperationName == "GetBlob" and StatusCode in ("200", "206")
| extend ip = tostring(split(CallerIpAddress, ":")[0])
| summarize bytes = sum(ResponseBodySize) by bin(TimeGenerated + 9h, 1d), episode = tostring(split(ObjectKey, "/")[-1]), ip, UserAgentHeader
| where bytes >= 1000000
| summarize count() by episode
| order by count_ desc
"@

# 管理画面を見た分は数えない
Show-Query "ページの閲覧" "AppPageViews | extend path = tostring(parse_url(Url).Path) | where path !startswith '/admin' | summarize count() by iff(isempty(path), '/', path) | order by count_ desc"
