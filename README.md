# 교통순찰대 홈페이지 (trafficpatrol-site)

스토어·AdMob 등록용 개인정보처리방침·이용약관 공개 URL 과 app-ads.txt 를 위한 정적 사이트.
`dokkaebi-site` 와 같은 구조·배포 방식이다. 프레임워크·빌드·외부 CDN 없음.

## 구조

- `public/index.html` 게임 소개 · 스크린샷 · 약관 링크
- `public/privacy.html`, `public/terms.html` 스토어에 넣을 단독 주소
- `public/en/` 같은 구조의 영어판 (상단 언어 메뉴로 전환)
- `public/style.css` 공용 스타일
- `public/shots/` 스크린샷 540×960 (jpg + webp). 원본은 `LAWLESS_ROADS/Logs/stageshots14` 와 커리어 검증 캡처
- `public/img/` 경찰 스프라이트 (원본 `LAWLESS_ROADS/Assets/Resources/officers`)
- `public/app-ads.txt` AdMob 광고 인증 파일(퍼블리셔 한 줄만, 주석 금지). 도메인 루트에서 `text/plain` 으로 나간다(GitHub Pages 기본).
  구글은 **Play 스토어 등록정보의 "웹사이트" 칸에 적힌 도메인**의 루트를 크롤링하므로 그 칸에 `https://trafficpatrol.jsoftcorp.com` 을 꼭 적는다. 반영까지 24시간~7일.
- `public/CNAME` GitHub Pages 커스텀 도메인
- `.github/workflows/deploy.yml` `prod` 에 push 될 때만 GitHub Pages 로 배포
- `deploy-site.ps1` 배포 한 줄 진입점

## 고치는 법

HTML 을 직접 고친다. 정책·약관은 한국어·영어 두 벌이니 **함께** 고친다.

개인정보처리방침은 j 결정(2026-11-22, "아동 제외, 광고비를 벌어야 한다")에 따라 도키비와 같은 틀이다:
Google Play 타겟 연령 **만 13세 이상**(한국 만 14세 이상), AdMob **맞춤형 광고 + 광고 ID**, EEA·영국은 **UMP 동의**, 광고는 **보상형만**.
광고 코드가 이와 달라지면(분석 도구 추가, 배너·전면 광고 추가 등) **방침을 먼저 고친다.**

## 배포하는 법

`main` 에서 `./deploy-site.ps1` 실행. 커밋·푸시 → `main`→`prod` PR 머지 → GitHub Actions 가 `public/` 을 GitHub Pages 에 올린다.
DNS: Cloudflare 에서 `trafficpatrol` CNAME → `jsoft0918.github.io` (프록시 끔, DNS only).
주소: https://trafficpatrol.jsoftcorp.com (개인정보처리방침 `/privacy.html`, 이용약관 `/terms.html`, 영어 `/en/privacy.html`)

## 출시 때 할 일

- 히어로의 "Google Play 출시 예정" 을 실제 스토어 배지 링크로 교체 (주석에 자리 있음, 패키지명 필요)
