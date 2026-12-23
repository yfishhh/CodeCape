param([switch]$AllPrograms)
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if ($AllPrograms){& node tools/verify.mjs --limits}
else {& node tools/verify.mjs --stage=1,7 --limits}
if ($LASTEXITCODE -ne 0) {throw 'Native tests failed.'}
