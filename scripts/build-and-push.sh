#!/bin/bash

# Build and push Docker image to Azure Container Registry
# Usage: ./scripts/build-and-push.sh <ACR_LOGIN_SERVER> <IMAGE_TAG>

set -e

ACR_LOGIN_SERVER=${1:-"your-acr.azurecr.io"}
IMAGE_TAG=${2:-"latest"}
IMAGE_NAME="brainerhub"
FULL_IMAGE_NAME="${ACR_LOGIN_SERVER}/${IMAGE_NAME}:${IMAGE_TAG}"

echo "Building Docker image..."
docker build -t ${FULL_IMAGE_NAME} .

echo "Logging into Azure Container Registry..."
az acr login --name ${ACR_LOGIN_SERVER%.azurecr.io}

echo "Pushing image to ACR..."
docker push ${FULL_IMAGE_NAME}

echo "Image pushed successfully: ${FULL_IMAGE_NAME}"

