# サイトを作って Azure Static Web Apps に上げる。先に infra/ で terraform apply を済ませておくこと
$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot

npm test
$env:APPLICATIONINSIGHTS_CONNECTION_STRING = terraform -chdir=infra output -raw connection_string
npm run build
$token = terraform -chdir=infra output -raw api_key
npx swa deploy site --deployment-token $token --env production
