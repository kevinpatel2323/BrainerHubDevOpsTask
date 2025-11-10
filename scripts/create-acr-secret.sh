#!/bin/bash

# Create ACR secret in Kubernetes
# Usage: ./scripts/create-acr-secret.sh <ACR_LOGIN_SERVER> <ACR_USERNAME> <ACR_PASSWORD>

set -e

ACR_SERVER=${1:-"your-acr.azurecr.io"}
ACR_USERNAME=${2}
ACR_PASSWORD=${3}
NAMESPACE=${4:-"brainerhub"}

if [ -z "$ACR_USERNAME" ] || [ -z "$ACR_PASSWORD" ]; then
    echo "Getting ACR credentials..."
    ACR_NAME=${ACR_SERVER%.azurecr.io}
    ACR_CREDS=$(az acr credential show --name ${ACR_NAME} --output json)
    ACR_USERNAME=$(echo $ACR_CREDS | jq -r '.username')
    ACR_PASSWORD=$(echo $ACR_CREDS | jq -r '.passwords[0].value')
fi

echo "Creating ACR secret in Kubernetes..."
kubectl create secret docker-registry acr-secret \
    --docker-server=${ACR_SERVER} \
    --docker-username=${ACR_USERNAME} \
    --docker-password=${ACR_PASSWORD} \
    --namespace=${NAMESPACE} \
    --dry-run=client -o yaml | kubectl apply -f -

echo "ACR secret created successfully in namespace: ${NAMESPACE}"

