# One-shot: push repo to GitHub + import docs into GitBook (ES + EN + PL + RU).
# Usage (PowerShell):
#   $env:GH_TOKEN = 'ghp_...'           # GitHub PAT with repo scope
#   $env:GITBOOK_API_TOKEN = 'gb_api_...'
#   .\scripts\publish-gitbook.ps1

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

if (-not $env:GH_TOKEN) {
  Write-Error 'Set GH_TOKEN (GitHub PAT with repo scope).'
}
if (-not $env:GITBOOK_API_TOKEN) {
  Write-Error 'Set GITBOOK_API_TOKEN (GitBook Developer token).'
}

$OrgId = 'XYj9POsK6WJSEwoBFXse'
$SpaceEs = '6OWftltXfFIeD32gkihm'
$SpaceEn = 'Q0UWxQsOXuse75xudeX9'
$SpacePl = 'jldX2lduMxbRojHNGQKV'
$SpaceRu = '6czcFKpLaeVv2V9nilfi'
$RepoName = 'meta-crypto-machine'

Write-Host 'Authenticating gh...'
$env:GH_TOKEN | gh auth login --with-token

$remote = git remote get-url origin 2>$null
if (-not $remote) {
  Write-Host "Creating GitHub repo $RepoName and pushing..."
  gh repo create $RepoName --source=. --remote=origin --push --public
} else {
  Write-Host "Pushing to existing remote..."
  git push -u origin main
}

$owner = (gh repo view --json nameWithOwner -q .nameWithOwner).Split('/')[0]
$repoUrl = "https://x-access-token:$($env:GH_TOKEN)@github.com/$owner/$RepoName.git"
Write-Host "Repo: $repoUrl"

function Import-GitBookSpace {
  param([string]$SpaceId, [string]$Dir, [string]$Label)
  $body = @{
    url = $repoUrl
    ref = 'refs/heads/main'
    repoProjectDirectory = $Dir
    force = $false
  } | ConvertTo-Json -Compress
  Write-Host "Importing $Label ($Dir) into space $SpaceId..."
  $resp = Invoke-RestMethod `
    -Method Post `
    -Uri "https://api.gitbook.com/v1/spaces/$SpaceId/git/import" `
    -Headers @{ Authorization = "Bearer $env:GITBOOK_API_TOKEN" } `
    -ContentType 'application/json' `
    -Body $body
  $resp | ConvertTo-Json -Depth 5
}

Import-GitBookSpace -SpaceId $SpaceEs -Dir 'docs' -Label 'Spanish'
Import-GitBookSpace -SpaceId $SpaceEn -Dir 'docs/en' -Label 'English'
if ($SpacePl -ne 'CHANGE_ME') {
  Import-GitBookSpace -SpaceId $SpacePl -Dir 'docs/pl' -Label 'Polish'
}
if ($SpaceRu -ne 'CHANGE_ME') {
  Import-GitBookSpace -SpaceId $SpaceRu -Dir 'docs/ru' -Label 'Russian'
}

Write-Host ''
Write-Host 'Done. Open each space in GitBook and click Publish if content looks correct:'
Write-Host "  ES: https://app.gitbook.com/o/$OrgId/s/$SpaceEs/"
Write-Host "  EN: https://app.gitbook.com/o/$OrgId/s/$SpaceEn/"
if ($SpacePl -ne 'CHANGE_ME') { Write-Host "  PL: https://app.gitbook.com/o/$OrgId/s/$SpacePl/" }
if ($SpaceRu -ne 'CHANGE_ME') { Write-Host "  RU: https://app.gitbook.com/o/$OrgId/s/$SpaceRu/" }
Write-Host ''
Write-Host 'Optional: add GitHub repo secrets for future docs sync:'
Write-Host '  GITBOOK_API_TOKEN, GITBOOK_ORG_ID, GITBOOK_SPACE_ID_ES, GITBOOK_SPACE_ID_EN, GITBOOK_SPACE_ID_PL, GITBOOK_SPACE_ID_RU, GITBOOK_GITHUB_PAT (private repos)'
