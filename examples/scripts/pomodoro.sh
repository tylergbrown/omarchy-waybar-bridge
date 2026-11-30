#!/usr/bin/env bash
# Tiny pomodoro for the Waybar Bridge demo. State in $XDG_RUNTIME_DIR.
f="${XDG_RUNTIME_DIR:-/tmp}/pomodoro.start"
if [ "$1" = toggle ]; then
  if [ -f "$f" ]; then rm -f "$f"; else date +%s > "$f"; fi
  exit 0
fi
if [ ! -f "$f" ]; then
  echo '{"text":"25:00","alt":"idle","tooltip":"Pomodoro idle: click to start","class":"idle"}'; exit 0
fi
left=$(( 1500 - ( $(date +%s) - $(cat "$f") ) ))
if [ $left -le 0 ]; then
  echo '{"text":"break","alt":"break","tooltip":"Take a break","class":"active"}'
else
  printf '{"text":"%02d:%02d","alt":"work","tooltip":"Focus: %d min left","class":"work"}\n' $((left/60)) $((left%60)) $((left/60))
fi
