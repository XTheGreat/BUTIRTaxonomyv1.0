# Mengirim isi .env.render.local ke FastAPI Cloud, lalu deploy ulang. Nilai tidak dicetak ke layar.
Set-Location $PSScriptRoot
$fastapi = ".\venv\Scripts\fastapi.exe"
$env:PYTHONIOENCODING = "utf-8"
$gagal = @()

foreach ($baris in Get-Content ".env.render.local") {
    if ($baris -notmatch '^([A-Z0-9_]+)=(.+)$') { continue }
    $nama = $Matches[1]
    $nilai = $Matches[2].Trim().Trim('"')
    $opsi = @("--value-stdin", "--no-redeploy")
    if ($nama -match 'KEY|SECRET|PASSWORD|DATABASE_URL') { $opsi += "--secret" }
    $nilai | & $fastapi cloud env set $nama @opsi | Out-Null
    if ($LASTEXITCODE -eq 0) { Write-Host "terkirim: $nama" } else { Write-Host "GAGAL: $nama"; $gagal += $nama }
}

if ($gagal.Count -gt 0) {
    Write-Host "Ada variabel yang gagal dikirim, deploy ulang dibatalkan."
    exit 1
}
& $fastapi deploy
