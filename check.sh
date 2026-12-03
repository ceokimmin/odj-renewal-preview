#!/bin/bash
# 오늘도자동 자료모음 — 맥미니 소스 위치 확인 (읽기 전용, 아무것도 바꾸지 않음)
# 맥미니 터미널에서:  bash 맥미니_확인.sh
# 결과는 바탕화면 '맥미니_확인결과.txt' 에 저장됩니다. 키·비밀번호로 보이는 줄은 가려서 저장합니다.
OUT="$HOME/Desktop/맥미니_확인결과.txt"
mask() { sed -E 's/((KEY|TOKEN|SECRET|PASS|PASSWORD|AUTH)[A-Za-z_]*["'"'"' ]*[:=>]+ *["'"'"']?)[^"'"'"' ,]+/\1***/Ig'; }
{
echo "=== 1. 실행 중인 Python 서버 ==="
lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | grep -i python
echo; echo "=== 2. 서버 스크립트와 실행 폴더 ==="
for pid in $(lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | awk '/[Pp]ython/{print $2}' | sort -u); do
  ps -o pid=,command= -p "$pid"
  lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n/  실행 폴더: /p'
done
echo; echo "=== 3. 소스 파일 위치 (data-daily-runtime 포함) ==="
grep -rl --include='*.py' "data-daily-runtime" "$HOME" 2>/dev/null | grep -v "/Library/" | head -20
echo; echo "=== 4. 자동 실행 (launchd) ==="
launchctl list 2>/dev/null | grep -v com.apple | head -40
ls -la "$HOME/Library/LaunchAgents" 2>/dev/null
for f in "$HOME"/Library/LaunchAgents/*.plist; do
  [ -f "$f" ] || continue
  echo "--- $f"; plutil -p "$f" 2>/dev/null | grep -Ei 'Label|Program|Arguments|"/|StartCalendar|Hour|Minute|StartInterval|WorkingDirectory|StandardOutPath' | mask
done
echo; echo "=== 5. 자동 실행 (cron) ==="
crontab -l 2>/dev/null | mask
echo; echo "=== 6. Tailscale 공개 설정 ==="
(tailscale funnel status || /Applications/Tailscale.app/Contents/MacOS/Tailscale funnel status) 2>&1 | head -20
echo; echo "=== 7. 원격 로그인 상태 ==="
systemsetup -getremotelogin 2>&1
echo; echo "=== 8. 소스 폴더 정보 ==="
for f in $(grep -rl --include='*.py' "data-daily-runtime" "$HOME" 2>/dev/null | grep -v "/Library/" | head -3); do
  d=$(dirname "$f"); echo "--- $d"; ls -la "$d" | head -40
  git -C "$d" log --oneline -5 2>/dev/null
  du -sh "$d" 2>/dev/null
done
} > "$OUT" 2>&1
echo "끝났어요. 바탕화면의 맥미니_확인결과.txt 를 보내 주세요: $OUT"
