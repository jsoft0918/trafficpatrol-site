# 홈페이지 배포 한 줄 진입점: main 에 커밋·푸시 -> main to prod PR 머지 -> CI 가 GitHub Pages 에 배포.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$repo = 'jsoft0918/trafficpatrol-site'

if ((git branch --show-current) -ne 'main') { throw 'main 브랜치에서 실행하세요.' }

if (git status --porcelain) {
    git add -A
    git commit -m 'site: update'
}
git fetch origin
git push origin main

$ahead = [int](git rev-list --count origin/prod..origin/main)
if ($ahead -eq 0) { Write-Host '바뀐 게 없어요. 배포할 것이 없습니다.'; exit 0 }

$pr = gh pr list --repo $repo --base prod --head main --state open --json number --jq '.[0].number'
if (-not $pr) {
    gh pr create --repo $repo --base prod --head main --title 'deploy: main to prod' --body 'homepage deploy'
    $pr = gh pr list --repo $repo --base prod --head main --state open --json number --jq '.[0].number'
}
gh pr merge $pr --repo $repo --merge
Write-Host '머지 완료. CI 가 배포합니다:'
Write-Host "https://github.com/$repo/actions/workflows/deploy.yml"
Write-Host '주소: https://trafficpatrol.jsoftcorp.com'
