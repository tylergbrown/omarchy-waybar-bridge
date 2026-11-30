#!/usr/bin/env bash
# Pending package updates as Waybar JSON (percentage drives format-icons).
n=$(checkupdates 2>/dev/null | wc -l)
[ -n "$WB_FAKE_UPDATES" ] && n=$WB_FAKE_UPDATES
p=$(( n >= 50 ? 100 : n * 2 ))
cls=""; [ "$n" -ge 25 ] && cls="critical"
printf '{"text":"%s","percentage":%d,"tooltip":"%s updates","class":"%s"}\n' "$n" "$p" "$n" "$cls"
