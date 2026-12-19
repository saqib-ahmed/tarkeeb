#!/usr/bin/env bash
# End-to-end test on the emulator: install, open, use the app, then the same with no internet.
set -u
OUT="$PWD/e2e-out"; mkdir -p "$OUT"
APK=$(ls out/*.apk | head -1)
adb install -r "$APK" || exit 1
# the test emulator's own apps (launcher) sometimes freeze on CI: hide Android's "isn't responding" pop-ups
adb shell settings put global hide_error_dialogs 1 || true
if [ "${NAV:-}" = threebutton ]; then adb shell cmd overlay enable com.android.internal.systemui.navbar.threebutton; sleep 3; fi
adb shell wm size > "$OUT/screen.txt"; adb shell getprop ro.build.version.release >> "$OUT/screen.txt"
adb logcat -c
status=0
# 1. no internet on the very first start: the app must show its own "connect once" screen
adb shell cmd connectivity airplane-mode enable; sleep 3
maestro test e2e/first-offline.yaml --format junit --output "$OUT/first-offline.xml" --test-output-dir "$OUT/first-offline" || status=1
adb shell cmd connectivity airplane-mode disable; sleep 8
maestro test e2e/online.yaml --format junit --output "$OUT/online.xml" --test-output-dir "$OUT/online" || status=1
# wait until the app reports that the website is saved on the phone (service worker), at most 4 minutes
for i in $(seq 1 48); do adb logcat -d | grep -q TARKEEB_OFFLINE_READY && { echo "offline ready after ~$((i*5))s"; echo "offline-ready ~$((i*5))s" > "$OUT/offline-ready.txt"; break; }; sleep 5; done
adb shell cmd connectivity airplane-mode enable; sleep 5
maestro test e2e/offline.yaml --format junit --output "$OUT/offline.xml" --test-output-dir "$OUT/offline" || status=1
adb shell cmd connectivity airplane-mode disable
adb logcat -d > "$OUT/logcat-full.txt"
grep -E "ReactNativeJS|chromium|AndroidRuntime|FATAL|com.tarkeeb.ppa" "$OUT/logcat-full.txt" > "$OUT/logcat-app.txt" || true
adb shell dumpsys package com.tarkeeb.ppa | grep -E "versionName|versionCode|targetSdk" > "$OUT/package.txt" || true
ls -la "$APK" out/*.aab > "$OUT/sizes.txt"
find "$OUT" -name "*.png" -exec cp {} "$OUT/" \; 2>/dev/null
echo "status=$status" > "$OUT/status.txt"
exit $status
