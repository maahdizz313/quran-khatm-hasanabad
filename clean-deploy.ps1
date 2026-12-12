$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$utf8 = New-Object System.Text.UTF8Encoding($false)

git checkout deploy
git checkout master -- app components data lib public types tsconfig.json eslint.config.mjs

$safiranPaths = @(
  "app\safiran",
  "components\safiran",
  "lib\safiran",
  "lib\safiran-audio.ts",
  "lib\safiran-missions.ts",
  "public\images\safiran"
)

foreach ($rel in $safiranPaths) {
  $full = Join-Path $PWD $rel
  if (Test-Path -LiteralPath $full) {
    Remove-Item -LiteralPath $full -Recurse -Force
    Write-Host "Deleted: $rel" -ForegroundColor Yellow
  }
}

Get-ChildItem -Path "app","components","lib","public" -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -like "*safiran*" } |
  ForEach-Object {
    Remove-Item -LiteralPath $_.FullName -Force
    Write-Host "Deleted: $($_.Name)" -ForegroundColor Yellow
  }

$pagePath = Join-Path $PWD "app\page.tsx"
$pageCode = [System.IO.File]::ReadAllText($pagePath, $utf8)
$pageCode = [regex]::Replace($pageCode, '(?s)\s*\{/\*\s*بنر ویژه بازی.*?\*/\}\s*<Link\s+href="/safiran"[\s\S]*?</Link>', '')
[System.IO.File]::WriteAllText($pagePath, $pageCode, $utf8)

$manifestPath = Join-Path $PWD "app\manifest.ts"
if (Test-Path -LiteralPath $manifestPath) {
  $manifestCode = [System.IO.File]::ReadAllText($manifestPath, $utf8)
  $manifestCode = [regex]::Replace($manifestCode, '(?s)\{\s*name:\s*"بازی سفیران"[\s\S]*?url:\s*"/safiran"[\s\S]*?\},?', '')
  [System.IO.File]::WriteAllText($manifestPath, $manifestCode, $utf8)
}

if (Test-Path -LiteralPath ".next") {
  Remove-Item -LiteralPath ".next" -Recurse -Force
}

npm run build

git add -A
git commit -m "Remove Safiran game completely from ParsPack deploy branch"
git push -u origin deploy
git checkout master
Write-Host "DONE: Safiran removed from deploy branch and pushed to GitHub." -ForegroundColor Green
