# BrainerHub Infrastructure on Azure

This directory contains Pulumi infrastructure-as-code for deploying BrainerHub to Azure Kubernetes Service (AKS).

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Pulumi

```bash
# Login to Pulumi
pulumi login

# Create or select stack
pulumi stack init dev
# or
pulumi stack select dev

# Set Azure location
pulumi config set azure-native:location "West US 2"

# Set service principal credentials (required)
pulumi config set brainerhub-azure:clientId <YOUR_CLIENT_ID>
pulumi config set --secret brainerhub-azure:clientSecret <YOUR_CLIENT_SECRET>

# Set database password (optional)
pulumi config set --secret brainerhub-azure:dbPassword <YOUR_DB_PASSWORD>
```

### 3. Preview Infrastructure

```bash
pulumi preview
```

### 4. Deploy Infrastructure

```bash
pulumi up
```

### 5. Get Outputs

```bash
# Get ACR login server
pulumi stack output acrLoginServerOutput

# Get AKS cluster name
pulumi stack output aksClusterName

# Get application service IP
pulumi stack output appServiceIP
```

## Configuration

### Required Configuration

- `clientId`: Azure Service Principal Client ID
- `clientSecret`: Azure Service Principal Client Secret (use --secret flag)

### Optional Configuration

- `location`: Azure region (default: "West US 2")
- `nodeCount`: Number of AKS nodes (default: 2)
- `nodeSize`: AKS node VM size (default: "Standard_DS2_v2")
- `dbHost`: Database host (default: "postgres-service")
- `dbPort`: Database port (default: "5432")
- `dbUser`: Database user (default: "postgres")
- `dbPassword`: Database password (default: "postgres")
- `dbName`: Database name (default: "brainerhub")
- `dbSynchronize`: Enable database synchronization (default: "true")
- `appReplicas`: Number of application replicas (default: 2)
- `domain`: Custom domain for ingress (optional)

### View Configuration

```bash
pulumi config
```

### Set Configuration

```bash
pulumi config set <key> <value>
pulumi config set --secret <key> <value>  # For sensitive data
```

## Building and Pushing Docker Image

After infrastructure is deployed:

```bash
# Get ACR login server
ACR_SERVER=$(pulumi stack output acrLoginServerOutput)

# Build and push image
../scripts/build-and-push.sh ${ACR_SERVER} latest
```

## Accessing Kubernetes Cluster

```bash
# Get AKS credentials
RESOURCE_GROUP=$(pulumi stack output resourceGroupName)
AKS_NAME=$(pulumi stack output aksClusterName)

az aks get-credentials --resource-group ${RESOURCE_GROUP} --name ${AKS_NAME}

# Verify connection
kubectl get nodes
```

## Cleaning Up

```bash
# Destroy all infrastructure
pulumi destroy
```

## Troubleshooting

See [AZURE_DEPLOYMENT.md](../AZURE_DEPLOYMENT.md) for detailed troubleshooting steps.

## Resources Created

- Azure Resource Group
- Azure Container Registry (ACR)
- Azure Kubernetes Service (AKS)
- Kubernetes Namespace
- PostgreSQL Deployment and Service
- Next.js Application Deployment and Service
- Persistent Volume Claims
- Secrets (Database and ACR)
- LoadBalancer Service

