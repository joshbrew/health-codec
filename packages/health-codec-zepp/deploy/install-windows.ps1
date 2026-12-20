[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$EnvironmentFile,
    [string]$TaskName = 'Health Codec Harvest',
    [switch]$StartNow
)
$ErrorActionPreference = 'Stop'
$envPath = (Resolve-Path -LiteralPath $EnvironmentFile).Path
$entryPath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../server/service-cli.mjs')).Path
$nodePath = (Get-Command node -CommandType Application).Source
$launcherPath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'run-windows.ps1')).Path
$powerShellPath = [System.Diagnostics.Process]::GetCurrentProcess().MainModule.FileName
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent()
if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) { throw 'Task already exists; inspect/remove it explicitly before replacement' }
& $nodePath $entryPath doctor --config $envPath
if ($LASTEXITCODE -ne 0) { throw 'Service preflight failed; fix the reported configuration/backend issue before registering the task' }
# Protect the key-bearing environment file; the task runs as this same user.
$acl = New-Object System.Security.AccessControl.FileSecurity
$acl.SetOwner($identity.User)
$acl.SetAccessRuleProtection($true, $false)
$acl.AddAccessRule((New-Object System.Security.AccessControl.FileSystemAccessRule($identity.User, 'FullControl', 'Allow')))
Set-Acl -LiteralPath $envPath -AclObject $acl
if (@($envPath, $entryPath, $launcherPath, $nodePath) | Where-Object { $_.Contains('"') }) { throw 'Unsupported quote in service path' }
$arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -File "' + $launcherPath + '" -EnvironmentFile "' + $envPath + '" -NodeExecutable "' + $nodePath + '" -EntryFile "' + $entryPath + '"'
$action = New-ScheduledTaskAction -Execute $powerShellPath -Argument $arguments -WorkingDirectory (Split-Path $envPath -Parent)
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity.Name
$principal = New-ScheduledTaskPrincipal -UserId $identity.Name -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew
# Registration is explicit. Existing tasks are not silently replaced.
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Single-owner wearable archive; loopback control and separate TLS ingress' | Out-Null
if ($StartNow) { Start-ScheduledTask -TaskName $TaskName }
Write-Output 'Registered at-logon harvest task. Check Task Scheduler history and the local control URL. It stops at logoff; a continuously available server is preferable for 24/7 use.'
