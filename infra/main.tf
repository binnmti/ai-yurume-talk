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

output "url" {
  value = "https://${azurerm_static_web_app_custom_domain.site.domain_name}"
}

# サイトをアップロードするときの鍵（deploy.ps1 が使う）
output "api_key" {
  value     = azurerm_static_web_app.site.api_key
  sensitive = true
}
