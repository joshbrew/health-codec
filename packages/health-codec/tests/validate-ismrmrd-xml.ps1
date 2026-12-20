# Optional independent development oracle, using the existing Windows/.NET XSD engine.
# Never run by the JS/browser parser. Resolves only the two explicit local files.
$ErrorActionPreference = 'Stop'
$packageRoot = Split-Path $PSScriptRoot -Parent
$schemaSet = New-Object System.Xml.Schema.XmlSchemaSet
$schemaSet.XmlResolver = $null
[void]$schemaSet.Add('http://www.ismrm.org/ISMRMRD', (Join-Path $packageRoot 'src/integrations/ismrmrd/schema/ismrmrd.xsd'))
$schemaSet.Compile()
$xmlSettings = New-Object System.Xml.XmlReaderSettings
$xmlSettings.Schemas = $schemaSet
$xmlSettings.ValidationType = [System.Xml.ValidationType]::Schema
$xmlSettings.DtdProcessing = [System.Xml.DtdProcessing]::Prohibit
$xmlSettings.XmlResolver = $null
$xmlReader = [System.Xml.XmlReader]::Create((Join-Path $PSScriptRoot 'fixtures/ismrmrd-header.xml'), $xmlSettings)
try {
    while ($xmlReader.Read()) {}
    'Independent .NET XSD validation of synthetic canonical header: passed'
} finally {
    $xmlReader.Dispose()
}
