#!/bin/sh
# puts "King Masası.app" on the Desktop (macOS)
set -eu; H=$(cd "$(dirname "$0")" && pwd); APP="$HOME/Desktop/King Masası.app"; I=$(mktemp -d)/k.iconset; mkdir "$I"
osacompile -o "$APP" -e "do shell script \"/bin/sh '$H/start.sh' > /dev/null 2>&1\""
for n in 16 32 128 256 512; do sips -z $n $n "$H/icon-512.png" --out "$I/icon_${n}x$n.png" >/dev/null; done; for n in 16 32 128 256; do sips -z $((n*2)) $((n*2)) "$H/icon-512.png" --out "$I/icon_${n}x$n@2x.png" >/dev/null; done
iconutil -c icns "$I" -o "$APP/Contents/Resources/applet.icns"; rm -f "$APP/Contents/Resources/Assets.car"; /usr/libexec/PlistBuddy -c "Delete :CFBundleIconName" "$APP/Contents/Info.plist" 2>/dev/null || true
codesign --force --deep -s - "$APP" 2>/dev/null; touch "$APP"; echo "$APP"
