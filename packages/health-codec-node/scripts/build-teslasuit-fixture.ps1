param([switch]$ProcessFixtures)
$ErrorActionPreference='Stop'
# Developer-only original synthetic peer. No Teslasuit headers, SDK or device required.
$sdkWorkspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$sdkOut=Join-Path $sdkWorkspace ('.temp/teslasuit-native-fixture/run-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $sdkOut | Out-Null
$sdkLocator=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
$sdkCompilerRoot=& $sdkLocator -products '*' -latest -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if(!$sdkCompilerRoot){throw 'Install Visual Studio C++ x64 build tools to compile the synthetic fixture.'}
$sdkSetup=Join-Path $sdkCompilerRoot 'VC/Auxiliary/Build/vcvars64.bat'
$sdkSource=Join-Path $sdkWorkspace 'packages/health-codec-node/tests/teslasuit-native-fixture.cpp'
$sdkDll=Join-Path $sdkOut 'teslasuit-synthetic.dll'
$sdkBatch=Join-Path $sdkOut 'compile.cmd'
$sdkAdditional=''
if($ProcessFixtures){
 foreach($sdkVariant in @(@('auto','/DFIXTURE_AUTO_STREAM'),@('terminal','/DFIXTURE_AUTO_STREAM /DFIXTURE_AUTO_TERMINAL'),@('badstop','/DFIXTURE_AUTO_STREAM /DFIXTURE_BAD_STOP'),@('slow','/DFIXTURE_AUTO_STREAM /DFIXTURE_SLOW_INIT'))){
  $sdkVariantName=$sdkVariant[0];$sdkVariantFlags=$sdkVariant[1]
  $sdkAdditional+="cl /nologo /std:c++17 /EHsc /LD /Od $sdkVariantFlags /Fo`"$sdkOut/$sdkVariantName.obj`" `"$sdkSource`" /link /OUT:`"$sdkOut/teslasuit-$sdkVariantName.dll`" /IMPLIB:`"$sdkOut/$sdkVariantName.lib`"`r`nif errorlevel 1 exit /b 1`r`n"
 }
}
@"
@echo off
call "$sdkSetup" >nul
if errorlevel 1 exit /b 1
cl /nologo /std:c++17 /EHsc /LD /Od /Fo"$sdkOut/fixture.obj" "$sdkSource" /link /OUT:"$sdkDll" /IMPLIB:"$sdkOut/fixture.lib"
if errorlevel 1 exit /b 1
cl /nologo /std:c++17 /EHsc /LD /Od /DFIXTURE_OMIT_VERSION /Fo"$sdkOut/incomplete.obj" "$sdkSource" /link /OUT:"$sdkOut/teslasuit-incomplete.dll" /IMPLIB:"$sdkOut/incomplete.lib"
if errorlevel 1 exit /b 1
$sdkAdditional
exit /b %errorlevel%
"@ | Set-Content -LiteralPath $sdkBatch
& cmd.exe /d /c $sdkBatch
if($LASTEXITCODE -ne 0){throw 'Synthetic Teslasuit peer compilation failed'}
$env:HEALTH_CODEC_TESLASUIT_FIXTURE=$sdkDll
$env:HEALTH_CODEC_TESLASUIT_FIXTURE_HASH=(Get-FileHash -LiteralPath $sdkDll -Algorithm SHA256).Hash.ToLowerInvariant()
$env:HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE=Join-Path $sdkOut 'teslasuit-incomplete.dll'
$env:HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE_HASH=(Get-FileHash -LiteralPath $env:HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE -Algorithm SHA256).Hash.ToLowerInvariant()
if($ProcessFixtures){
 $sdkFixtureInfo=@{}
 foreach($sdkVariantName in @('auto','terminal','badstop','slow')){
  $sdkVariantDll=Join-Path $sdkOut "teslasuit-$sdkVariantName.dll"
  $sdkFixtureInfo[$sdkVariantName]=@{path=$sdkVariantDll;hash=(Get-FileHash -LiteralPath $sdkVariantDll -Algorithm SHA256).Hash.ToLowerInvariant()}
 }
 $env:HEALTH_CODEC_TESLASUIT_PROCESS_FIXTURES=Join-Path $sdkOut 'process-fixtures.json'
 $sdkFixtureInfo|ConvertTo-Json -Depth 4|Set-Content -LiteralPath $env:HEALTH_CODEC_TESLASUIT_PROCESS_FIXTURES
}
Write-Output 'Synthetic peer ready; test environment set for this PowerShell session. No vendor SDK/device used.'
