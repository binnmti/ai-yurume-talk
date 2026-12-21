# 録った音声に、毎回同じ処理をかける。
#   1. MaxGap 秒より長い間を MaxGap 秒に縮める。間の真ん中を切るので、話の前後は削らない
#   2. ピークを抑え、音量を -16 LUFS にそろえる（2パス、全体を同じ量だけ上げ下げする）
# 使い方: pwsh process-audio.ps1 -In raw.m4a -Out N.m4a
# 切った場所は <Out>.cuts.txt に残る（元の音声での秒）
param(
    [Parameter(Mandatory)] [string] $In,
    [Parameter(Mandatory)] [string] $Out,
    [double] $MaxGap = 0.7,   # 残す間の上限（秒）
    [int] $SilenceDb = -45    # これより静かなら無音とみなす
)
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture

# 1. 間を測り、上限を超えた分を間の真ん中から切る
$det = ffmpeg -hide_banner -nostats -i $In -af "aformat=channel_layouts=mono,silencedetect=n=${SilenceDb}dB:d=$MaxGap" -f null - 2>&1 | Out-String
$cuts = foreach ($mt in [regex]::Matches($det, 'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)')) {
    $end = [double]::Parse($mt.Groups[1].Value, $inv); $dur = [double]::Parse($mt.Groups[2].Value, $inv)
    $start = $end - $dur
    [pscustomobject]@{ From = $start + $MaxGap / 2; To = $end - $MaxGap / 2 }
}
$cuts | ForEach-Object { $_.From.ToString('F3', $inv) + "`t" + $_.To.ToString('F3', $inv) } | Set-Content "$Out.cuts.txt"
# ffmpeg は長い式を読めないので、20か所ずつの aselect に分けて並べる（t は asetpts まで元の時刻のまま）
$terms = @($cuts | ForEach-Object { 'between(t,{0},{1})' -f $_.From.ToString('F3', $inv), $_.To.ToString('F3', $inv) })
$selects = for ($i = 0; $i -lt $terms.Count; $i += 20) {
    "aselect='not(" + ($terms[$i..([Math]::Min($i + 19, $terms.Count - 1))] -join '+') + ")'"
}
$trim = if ($selects) { ($selects -join ',') + ',asetpts=N/SR/TB' } else { 'anull' }
$limit = 'alimiter=limit=0.79:level=disabled'   # 約 -2 dBFS
$filter = Join-Path ([IO.Path]::GetTempPath()) "process-audio-$PID.txt"

try {
    # 2. 1パス目: 音量を測る
    "$trim,$limit,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" | Set-Content $filter -NoNewline
    $log = ffmpeg -hide_banner -nostats -i $In -/af $filter -f null - 2>&1 | Out-String
    $m = ($log.Substring($log.LastIndexOf('{')) -replace '(?s)\}.*', '}') | ConvertFrom-Json

    # 2パス目: 測った値で、全体を同じ量だけ上げ下げする
    "$trim,$limit,loudnorm=I=-16:TP=-1.5:LRA=11:linear=true:" +
    "measured_I=$($m.input_i):measured_TP=$($m.input_tp):measured_LRA=$($m.input_lra):" +
    "measured_thresh=$($m.input_thresh):offset=$($m.target_offset)" | Set-Content $filter -NoNewline
    ffmpeg -hide_banner -nostats -loglevel error -y -i $In -/af $filter -ar 48000 -c:a aac -b:a 128k $Out
    if ($LASTEXITCODE) { throw 'ffmpeg failed' }
} finally { Remove-Item $filter -ErrorAction SilentlyContinue }
