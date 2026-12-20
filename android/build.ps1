$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Set-Location "$PSScriptRoot/.."
$name=([xml](Get-Content android/AndroidManifest.xml -Encoding UTF8 -Raw)).manifest.versionName
$sdk=(Resolve-Path '../../../../moviedl/.local-android-sdk').Path
$bin="$sdk/build-tools/36.0.0"
$jdk=(Resolve-Path '../../../../moviedl/.tool-downloads/jdk17/jdk-17.0.20.1+1/bin').Path
$lib="$sdk/platforms/android-36/android.jar"
$out=(Resolve-Path output/mobile).Path
New-Item "$out/classes" -ItemType Directory -Force|Out-Null
node --input-type=module -e "import {build} from 'vite';import fs from 'node:fs';const root='output/mobile/assets';const paths=fs.readdirSync(root,{recursive:true}).filter(p=>p.endsWith('.png.webp')).map(p=>'/'+p.split(String.fromCharCode(92)).join('/').slice(0,-5));await build({configFile:false,define:{__PACKED_WEBP__:JSON.stringify(paths)},build:{outDir:'output/mobile/assets',emptyOutDir:false,copyPublicDir:false,rollupOptions:{output:{entryFileNames:'mobile.js',assetFileNames:'mobile.[ext]'}}}})"
& "$jdk/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath $lib -d "$out/classes" android/GameActivity.java android/GameSound.java android/SoundMixer.java
$classes=(Get-ChildItem "$out/classes" -Filter *.class -Recurse).FullName
& "$jdk/java.exe" -cp "$bin/lib/d8.jar" com.android.tools.r8.D8 --lib $lib --min-api 26 --output $out $classes
& "$bin/aapt2.exe" compile --dir android/res -o "$out/icons.zip"
& "$bin/aapt2.exe" link "$out/icons.zip" -I $lib --manifest android/AndroidManifest.xml -o "$out/app.zip" --min-sdk-version 26 --target-sdk-version 35
Push-Location $out
try{
 & "$jdk/jar.exe" -u0f app.zip classes.dex assets
 & "$bin/zipalign.exe" -f 4 app.zip aligned.apk
 $key="$env:USERPROFILE/.android/superchd-local.jks"
 # Key and password stay on this computer. A new key could not update installed copies, so never create one here.
 if(!(Test-Path $key)-or!(Test-Path key.pass)){throw 'signing key or output/mobile/key.pass is missing'}
 $apk="../releases/SuperC-HD-Android-$name.apk"
 if(Test-Path $apk){throw "$apk already exists"}
 & "$jdk/java.exe" -jar "$bin/lib/apksigner.jar" sign --ks $key --ks-pass file:key.pass --out $apk aligned.apk
 & "$jdk/java.exe" -jar "$bin/lib/apksigner.jar" verify --verbose $apk
 & "$bin/aapt.exe" dump badging $apk |Select-String 'package:|launchable-activity|sdkVersion'
}finally{Pop-Location}

