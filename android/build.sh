#!/bin/sh
# builds king-puantaj.apk: sh build.sh   (tools in ~/android-tools; the signing key in keys/ must be kept, or updates can't be installed over the old app)
set -eu; cd "$(dirname "$0")"; T=$HOME/android-tools; export JAVA_HOME=$T/jdk/Contents/Home; PATH=$JAVA_HOME/bin:$PATH; B=$T/build-tools/36.0.0; J=$T/platforms/android-36/android.jar; V=${VERSION:-1}; OUT=${OUT:-../king-puantaj.apk}   # DEBUG=--debug-mode OUT=build/test.apk makes a copy for tests
rm -rf build; mkdir -p build/assets/fonts build/classes keys; chmod 700 keys
cp ../index.html ../style.css ../app.js ../engine.js ../words.js ../art.js ../studio.svg build/assets/; cp ../fonts/* build/assets/fonts/; mkdir build/assets/table; cp ../table/index.html ../table/table.js ../table/table.css ../table/rules.js ../table/qr.js ../table/icon-180.png build/assets/table/
python3 -I icon.py
$B/aapt2 compile --dir res -o build/res.zip
$B/aapt2 link ${DEBUG:-} -o build/a.apk -I $J --manifest AndroidManifest.xml -A build/assets --min-sdk-version 26 --target-sdk-version 35 --version-code "$V" --version-name "1.$V" build/res.zip
javac -nowarn --release 17 -Xlint:-options -cp $J -d build/classes src/app/kingpuantaj/*.java
$B/d8 --release --min-api 26 --lib $J --output build $(find build/classes -name '*.class')
(cd build && zip -q -9 a.apk classes.dex)
$B/zipalign -f 4 build/a.apk build/b.apk
if [ ! -f keys/king.p12 ]; then (umask 077; openssl rand -hex 24 > keys/pass; keytool -genkeypair -keystore keys/king.p12 -storetype PKCS12 -storepass:file keys/pass -alias king -keyalg RSA -keysize 3072 -validity 20000 -dname "CN=Can Studios" 2>/dev/null); fi
$B/apksigner sign --ks keys/king.p12 --ks-key-alias king --ks-pass file:keys/pass --out "$OUT" build/b.apk; rm -f "$OUT.idsig"
$B/apksigner verify --print-certs "$OUT" | head -1; ls -l "$OUT"
