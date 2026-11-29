param([string]$Output = "..\classfolio-submission.zip")
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$out = [IO.Path]::GetFullPath((Join-Path $root $Output))
Push-Location $root
try {
  & node.exe scripts/loc.mjs --gate
  if ($LASTEXITCODE -ne 0) { throw "product LOC packaging gate failed" }
} finally {
  Pop-Location
}
if (Test-Path $out) { Remove-Item $out -Force }
$staging = Join-Path ([IO.Path]::GetTempPath()) ("classfolio-" + [guid]::NewGuid())
$stageRoot = Join-Path $staging 'Classfolio'
New-Item -ItemType Directory -Force $stageRoot | Out-Null
try {
  robocopy $root $stageRoot /E /XD node_modules dist coverage .vite .vscode .cursor .codex /XF *.zip .env .env.* *.pem *.key *.p12 *.pfx | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy failed with exit code $LASTEXITCODE" }
  # Compress-Archive silently skips hidden folders such as .git. bsdtar preserves
  # them and chooses ZIP from the output extension.
  & tar.exe -a -c -f $out -C $staging Classfolio
  if ($LASTEXITCODE -ne 0) { throw "tar failed with exit code $LASTEXITCODE" }
  Write-Output "Created $out"
} finally { Remove-Item $staging -Recurse -Force -ErrorAction SilentlyContinue }
