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

output "url" {
  value = "https://${azurerm_static_web_app.site.default_host_name}"
}

# サイトをアップロードするときの鍵（deploy.ps1 が使う）
output "api_key" {
  value     = azurerm_static_web_app.site.api_key
  sensitive = true
}
