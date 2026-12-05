param(
    [string]$AndroidSdk = "C:\Android\sdk",
    [string]$OutputApkName = "Uangku.apk"
)

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackupDir = Join-Path $ProjectRoot "backup-penting"
$KeystorePath = Join-Path $BackupDir "uangku-release.keystore"
$KeystorePropsPath = Join-Path $BackupDir "keystore.properties"
$AndroidDir = Join-Path $ProjectRoot "android"
$GradlePropertiesPath = Join-Path $AndroidDir "gradle.properties"
$BuildGradlePath = Join-Path $AndroidDir "app\build.gradle"
$OutputApkPath = Join-Path $ProjectRoot $OutputApkName
$CxxStagingDir = "C:\u-cxx"

if (-not (Test-Path $AndroidSdk)) {
    throw "Android SDK tidak ditemukan di: $AndroidSdk"
}

$env:ANDROID_HOME = $AndroidSdk
$env:ANDROID_SDK_ROOT = $AndroidSdk

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
}

if (-not (Test-Path $KeystorePath) -or -not (Test-Path $KeystorePropsPath)) {
    Write-Host "[1/5] Membuat release keystore baru di $KeystorePath ..."
    $bytes = New-Object byte[] 18
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $pass = [Convert]::ToBase64String($bytes) -replace '[^a-zA-Z0-9]', 'A'

    & keytool -genkeypair -v `
        -storetype PKCS12 `
        -keystore $KeystorePath `
        -alias "uangku-release" `
        -keyalg RSA `
        -keysize 2048 `
        -validity 10000 `
        -storepass $pass `
        -keypass $pass `
        -dname "CN=Uangku, OU=Mobile, O=Uangku, L=Jakarta, ST=DKI Jakarta, C=ID"

    if ($LASTEXITCODE -ne 0) {
        throw "Gagal membuat keystore dengan keytool."
    }

    $propsContent = @(
        "storeFile=../../backup-penting/uangku-release.keystore",
        "storePassword=$pass",
        "keyAlias=uangku-release",
        "keyPassword=$pass"
    ) -join "`n"
    Set-Content -Path $KeystorePropsPath -Value $propsContent -Encoding UTF8
} else {
    Write-Host "[1/5] Menggunakan release keystore yang sudah ada di $KeystorePath"
}

if (-not (Test-Path $AndroidDir)) {
    Write-Host "[2/5] Menjalankan expo prebuild --platform android..."
    Push-Location $ProjectRoot
    npx expo prebuild --platform android --no-install
    $preCode = $LASTEXITCODE
    Pop-Location
    if ($preCode -ne 0) { throw "expo prebuild gagal." }
} else {
    Write-Host "[2/5] Direktori android/ sudah ada."
}

Write-Host "[3/5] Memastikan optimasi ukuran APK aktif di gradle.properties..."
$gradleProps = Get-Content $GradlePropertiesPath -Raw
$gradleProps = $gradleProps -replace 'reactNativeArchitectures=.*', 'reactNativeArchitectures=armeabi-v7a,arm64-v8a'
$gradleProps = $gradleProps -replace 'expo\.useLegacyPackaging=.*', 'expo.useLegacyPackaging=true'
if ($gradleProps -notmatch 'android\.enableShrinkResourcesInReleaseBuilds=true') {
    $gradleProps = $gradleProps -replace 'android\.enableMinifyInReleaseBuilds=true', "android.enableMinifyInReleaseBuilds=true`nandroid.enableShrinkResourcesInReleaseBuilds=true"
}
Set-Content -Path $GradlePropertiesPath -Value $gradleProps -Encoding UTF8

Write-Host "[4/5] Membangun release APK yang ditandatangani..."
Push-Location $AndroidDir
.\gradlew.bat assembleRelease --no-daemon --max-workers=2
$gradleExit = $LASTEXITCODE
Pop-Location
if ($gradleExit -ne 0) {
    throw "Gradle assembleRelease gagal dengan exit code $gradleExit."
}

$RawReleaseApk = Join-Path $AndroidDir "app\build\outputs\apk\release\app-release.apk"
if (-not (Test-Path $RawReleaseApk)) {
    throw "File app-release.apk tidak ditemukan setelah build."
}

Copy-Item -Path $RawReleaseApk -Destination $OutputApkPath -Force

Write-Host "[5/5] Memverifikasi tanda tangan digital APK..."
$apksigner = Get-ChildItem (Join-Path $AndroidSdk "build-tools") -Recurse -Filter "apksigner.bat" |
    Sort-Object FullName -Descending |
    Select-Object -First 1

if ($apksigner) {
    & $apksigner.FullName verify --print-certs $OutputApkPath
    if ($LASTEXITCODE -ne 0) {
        throw "Verifikasi tanda tangan APK gagal."
    }
}

if (Test-Path $CxxStagingDir) {
    cmd /c rd /s /q "\\?\$CxxStagingDir" 2>$null
}

$apkInfo = Get-Item $OutputApkPath
$sizeMb = [Math]::Round($apkInfo.Length / 1MB, 2)
Write-Host ""
Write-Host "SELESAI! APK release siap distribusi:"
Write-Host "  Path   : $($apkInfo.FullName)"
Write-Host "  Ukuran : $sizeMb MB ($($apkInfo.Length) byte)"
