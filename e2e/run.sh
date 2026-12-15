#!/usr/bin/env bash
# End-to-end test on the emulator: install, open, use the app, then the same with no internet.
set -u
OUT="$PWD/e2e-out"; mkdir -p "$OUT"
APK=$(ls out/*.apk | head -1)
adb install -r "$APK" || exit 1
adb logcat -c
status=0
maestro test e2e/online.yaml --format junit --output "$OUT/online.xml" --test-output-dir "$OUT/online" || status=1
# give the service worker time to finish saving the app for offline use
sleep 45
adb shell cmd connectivity airplane-mode enable; sleep 5
maestro test e2e/offline.yaml --format junit --output "$OUT/offline.xml" --test-output-dir "$OUT/offline" || status=1
adb shell cmd connectivity airplane-mode disable
adb logcat -d > "$OUT/logcat-full.txt"
grep -E "ReactNativeJS|chromium|AndroidRuntime|FATAL|com.tarkeeb.app" "$OUT/logcat-full.txt" > "$OUT/logcat-app.txt" || true
adb shell dumpsys package com.tarkeeb.app | grep -E "versionName|versionCode|targetSdk" > "$OUT/package.txt" || true
ls -la "$APK" out/*.aab > "$OUT/sizes.txt"
find "$OUT" -name "*.png" -exec cp {} "$OUT/" \; 2>/dev/null
echo "status=$status" > "$OUT/status.txt"
exit $status
