terraform {
  required_version = ">= 1.6"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}

variable "subscription_id" {
  type        = string
  description = "デプロイ先の Azure サブスクリプション ID"
}

resource "azurerm_resource_group" "site" {
  name     = "rg-ai-yurume-talk"
  location = "eastasia"
}

resource "azurerm_static_web_app" "site" {
  name                = "ai-yurume-talk"
  resource_group_name = azurerm_resource_group.site.name
  location            = azurerm_resource_group.site.location
  sku_tier            = "Free"
  sku_size            = "Free"

  app_settings = {
    CLAPS_CONNECTION = azurerm_storage_account.audio.primary_connection_string
  }
}

# binnmti.net の DNS（Squarespace）に、default_host_name への CNAME を先に入れておくこと
resource "azurerm_static_web_app_custom_domain" "site" {
  static_web_app_id = azurerm_static_web_app.site.id
  domain_name       = "ai-yurume-talk.binnmti.net"
  validation_type   = "cname-delegation"

  # Azure から読み戻せない値なので、取り込んだあとの差分（作り直し）を防ぐ
  lifecycle {
    ignore_changes = [validation_type]
  }
}

resource "azurerm_storage_account" "audio" {
  name                     = "aiyurumetalk"
  resource_group_name      = azurerm_resource_group.site.name
  location                 = "japaneast"
  account_tier             = "Standard"
  account_replication_type = "LRS"

  # 指定しないと、ブラウザからの途中再生（Range）が効かない
  blob_properties {
    default_service_version = "2020-06-12"
  }
}

# 誰でも聴ける。一覧は見せない
resource "azurerm_storage_container" "audio" {
  name                  = "audio"
  storage_account_id    = azurerm_storage_account.audio.id
  container_access_type = "blob"
}

# 拍手の数（api/ が読み書きする）
resource "azurerm_storage_table" "claps" {
  name               = "claps"
  storage_account_id = azurerm_storage_account.audio.id
}

# アクセス解析。ページの閲覧（Application Insights）と音声のダウンロード（Blob のログ）を同じ場所に集める
resource "azurerm_log_analytics_workspace" "site" {
  name                = "ai-yurume-talk"
  resource_group_name = azurerm_resource_group.site.name
  location            = "japaneast"
  sku                 = "PerGB2018"
  retention_in_days   = 90
  daily_quota_gb      = 0.1
}

resource "azurerm_application_insights" "site" {
  name                = "ai-yurume-talk"
  resource_group_name = azurerm_resource_group.site.name
  location            = azurerm_log_analytics_workspace.site.location
  workspace_id        = azurerm_log_analytics_workspace.site.id
  application_type    = "web"
}

resource "azurerm_monitor_diagnostic_setting" "audio" {
  name                       = "downloads"
  target_resource_id         = "${azurerm_storage_account.audio.id}/blobServices/default"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.site.id

  enabled_log {
    category = "StorageRead"
  }
}

output "url" {
  value = "https://${azurerm_static_web_app_custom_domain.site.domain_name}"
}

# サイトをアップロードするときの鍵（deploy.ps1 が使う）
output "api_key" {
  value     = azurerm_static_web_app.site.api_key
  sensitive = true
}

# ページの計測先（deploy.ps1 が使う）
output "connection_string" {
  value     = azurerm_application_insights.site.connection_string
  sensitive = true
}

output "workspace_id" {
  value = azurerm_log_analytics_workspace.site.workspace_id
}
