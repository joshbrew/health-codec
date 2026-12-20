param(
    [Parameter(Mandatory = $true)][string]$EnvironmentFile,
    [Parameter(Mandatory = $true)][string]$NodeExecutable,
    [Parameter(Mandatory = $true)][string]$EntryFile
)
$ErrorActionPreference = 'Stop'
# Arguments stay literal; the key remains in the restricted file, never command-line text.
& $NodeExecutable ('--env-file=' + $EnvironmentFile) $EntryFile start
exit $LASTEXITCODE
