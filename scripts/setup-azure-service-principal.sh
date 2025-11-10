#!/bin/bash

# Script to create Azure Service Principal for AKS
# Usage: ./scripts/setup-azure-service-principal.sh <RESOURCE_GROUP_NAME> <SP_NAME>

set -e

RESOURCE_GROUP=${1:-"brainerhub-rg"}
SP_NAME=${2:-"brainerhub-sp"}

echo "Creating Azure Service Principal: ${SP_NAME}"

# Create service principal
SP_OUTPUT=$(az ad sp create-for-rbac --name ${SP_NAME} --skip-assignment --output json)

CLIENT_ID=$(echo $SP_OUTPUT | jq -r '.appId')
CLIENT_SECRET=$(echo $SP_OUTPUT | jq -r '.password')
SP_OBJECT_ID=$(az ad sp show --id ${CLIENT_ID} --query objectId -o tsv)

echo "Service Principal created successfully!"
echo "Client ID: ${CLIENT_ID}"
echo "Client Secret: ${CLIENT_SECRET}"
echo "Object ID: ${SP_OBJECT_ID}"

# Get subscription ID and resource group ID
SUBSCRIPTION_ID=$(az account show --query id -o tsv)
RG_ID=$(az group show --name ${RESOURCE_GROUP} --query id -o tsv)

# Assign Contributor role to service principal
echo "Assigning Contributor role to service principal..."
az role assignment create \
    --assignee ${CLIENT_ID} \
    --role "Contributor" \
    --scope ${RG_ID}

# Assign Network Contributor role (required for AKS)
echo "Assigning Network Contributor role..."
az role assignment create \
    --assignee ${CLIENT_ID} \
    --role "Network Contributor" \
    --scope ${RG_ID}

echo "Service Principal setup completed!"
echo ""
echo "Add these to your Pulumi config:"
echo "  pulumi config set brainerhub-azure:clientId ${CLIENT_ID}"
echo "  pulumi config set --secret brainerhub-azure:clientSecret ${CLIENT_SECRET}"

