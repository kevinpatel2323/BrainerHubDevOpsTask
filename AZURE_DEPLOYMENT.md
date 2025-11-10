# Azure Kubernetes Service (AKS) Deployment Guide

This guide explains how to deploy the BrainerHub Next.js application to Microsoft Azure using Docker containers and Kubernetes (AKS) orchestration with Pulumi infrastructure-as-code.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Architecture Overview](#architecture-overview)
3. [Setup Steps](#setup-steps)
4. [Infrastructure Deployment](#infrastructure-deployment)
5. [Application Deployment](#application-deployment)
6. [Accessing the Application](#accessing-the-application)
7. [Troubleshooting](#troubleshooting)
8. [Cleanup](#cleanup)

## Prerequisites

### Required Accounts and Tools

1. **Azure Account** with active subscription
2. **Pulumi Account** (free tier available)
3. **Azure CLI** installed and configured
4. **Pulumi CLI** installed
5. **Docker** installed
6. **kubectl** installed
7. **Node.js** and **npm** installed

### Install Required Tools

```bash
# Install Azure CLI
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# Install Pulumi CLI
curl -fsSL https://get.pulumi.com | sh

# Install kubectl
az aks install-cli

# Verify installations
az --version
pulumi version
kubectl version --client
docker --version
```

### Azure CLI Login

```bash
# Login to Azure
az login

# Set your subscription
az account list --output table
az account set --subscription "Your-Subscription-Name"
```

### Pulumi Login

```bash
# Login to Pulumi
pulumi login

# This will open a browser for authentication
```

## Architecture Overview

The deployment consists of:

1. **Azure Resource Group**: Container for all resources
2. **Azure Container Registry (ACR)**: Stores Docker images
3. **Azure Kubernetes Service (AKS)**: Managed Kubernetes cluster
4. **Kubernetes Resources**:
   - Namespace: `brainerhub`
   - PostgreSQL Deployment: Database server
   - Next.js Application Deployment: Main application
   - Services: LoadBalancer for external access
   - Secrets: Database credentials and ACR authentication
   - Persistent Volume: Database storage

### Network Flow

```
Internet → Azure Load Balancer → Kubernetes Service → Next.js Pods
                                                      ↓
                                                 PostgreSQL Pod
```

## Setup Steps

### 1. Clone and Navigate to Project

```bash
cd BrainerHub
```

### 2. Install Infrastructure Dependencies

```bash
cd infrastructure
npm install
```

### 3. Create Azure Service Principal

A service principal is required for AKS to interact with Azure resources.

```bash
# Make script executable
chmod +x ../scripts/setup-azure-service-principal.sh

# Run the script (replace with your resource group name)
../scripts/setup-azure-service-principal.sh brainerhub-rg brainerhub-sp
```

The script will output:
- `Client ID`: Save this for Pulumi config
- `Client Secret`: Save this securely for Pulumi config

**Alternative Manual Method:**

```bash
# Create service principal
az ad sp create-for-rbac --name brainerhub-sp --skip-assignment

# Note the appId (clientId) and password (clientSecret)
# Get your subscription ID
SUBSCRIPTION_ID=$(az account show --query id -o tsv)

# Assign Contributor role (replace with your values)
az role assignment create \
    --assignee <CLIENT_ID> \
    --role "Contributor" \
    --scope /subscriptions/${SUBSCRIPTION_ID}

# Assign Network Contributor role
az role assignment create \
    --assignee <CLIENT_ID> \
    --role "Network Contributor" \
    --scope /subscriptions/${SUBSCRIPTION_ID}
```

### 4. Configure Pulumi

```bash
cd infrastructure

# Initialize Pulumi stack (if not already done)
pulumi stack init dev

# Set Azure location
pulumi config set azure-native:location "West US 2"

# Set service principal credentials
pulumi config set brainerhub-azure:clientId <YOUR_CLIENT_ID>
pulumi config set --secret brainerhub-azure:clientSecret <YOUR_CLIENT_SECRET>

# Set database password (optional, defaults provided)
pulumi config set --secret brainerhub-azure:dbPassword <YOUR_DB_PASSWORD>

# Set custom domain (optional, for ingress)
pulumi config set brainerhub-azure:domain your-domain.com

# Review configuration
pulumi config
```

### 5. Preview Infrastructure

```bash
# Preview what will be created
pulumi preview
```

## Infrastructure Deployment

### Deploy with Pulumi

```bash
# Deploy infrastructure
pulumi up

# Follow the prompts to confirm deployment
# This will create:
# - Resource Group
# - Azure Container Registry (ACR)
# - Azure Kubernetes Service (AKS)
# - Kubernetes namespace and resources
```

The deployment will take approximately 15-20 minutes. Pulumi will output:
- Resource Group Name
- AKS Cluster Name
- ACR Login Server
- Application Service IP (once LoadBalancer is provisioned)

### Get AKS Credentials

```bash
# Get ACR login server from Pulumi output
pulumi stack output acrLoginServerOutput

# Get AKS credentials
RESOURCE_GROUP=$(pulumi stack output resourceGroupName)
AKS_NAME=$(pulumi stack output aksClusterName)

az aks get-credentials --resource-group ${RESOURCE_GROUP} --name ${AKS_NAME}

# Verify connection
kubectl get nodes
```

## Application Deployment

### 1. Build and Push Docker Image

```bash
# Get ACR login server
ACR_SERVER=$(pulumi stack output acrLoginServerOutput)

# Login to ACR
az acr login --name ${ACR_SERVER%.azurecr.io}

# Build and push image
chmod +x ../scripts/build-and-push.sh
../scripts/build-and-push.sh ${ACR_SERVER} latest
```

**Manual Method:**

```bash
# Build Docker image
docker build -t ${ACR_SERVER}/brainerhub:latest .

# Push to ACR
docker push ${ACR_SERVER}/brainerhub:latest
```

### 2. Update Kubernetes Deployment with Image

The Pulumi code automatically references the ACR image. If you need to update manually:

```bash
# Update deployment with new image
kubectl set image deployment/brainerhub \
    brainerhub=${ACR_SERVER}/brainerhub:latest \
    --namespace=brainerhub
```

### 3. Verify Deployment

```bash
# Check pods
kubectl get pods -n brainerhub

# Check services
kubectl get services -n brainerhub

# Check deployments
kubectl get deployments -n brainerhub

# View logs
kubectl logs -f deployment/brainerhub -n brainerhub
```

### 4. Wait for LoadBalancer IP

```bash
# Get LoadBalancer external IP
kubectl get service brainerhub-service -n brainerhub -w

# Or get from Pulumi output
pulumi stack output appServiceIP
```

## Accessing the Application

### Using LoadBalancer Service

Once the LoadBalancer is provisioned (takes 2-5 minutes), get the external IP:

```bash
# Get external IP
EXTERNAL_IP=$(kubectl get service brainerhub-service -n brainerhub -o jsonpath='{.status.loadBalancer.ingress[0].ip}')

echo "Application URL: http://${EXTERNAL_IP}"
```

Access the application at:
- **Application**: `http://<EXTERNAL_IP>`
- **Health Check**: `http://<EXTERNAL_IP>/api/health`
- **API Endpoints**: `http://<EXTERNAL_IP>/api/users`

### Using Ingress (Optional)

If you have a domain and want to use Ingress:

1. **Install NGINX Ingress Controller:**

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.1/deploy/static/provider/cloud/deploy.yaml
```

2. **Install Cert-Manager (for SSL):**

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
```

3. **Update Ingress with your domain:**

Edit `kubernetes/ingress.yaml` and update the host, then apply:

```bash
kubectl apply -f kubernetes/ingress.yaml
```

4. **Access via domain:**

Your application will be available at your configured domain.

## Troubleshooting

### Check Pod Status

```bash
# List all pods
kubectl get pods -n brainerhub

# Describe a pod for details
kubectl describe pod <pod-name> -n brainerhub

# View pod logs
kubectl logs <pod-name> -n brainerhub
```

### Database Connection Issues

```bash
# Check PostgreSQL pod
kubectl get pods -n brainerhub | grep postgres

# Check PostgreSQL logs
kubectl logs deployment/postgres -n brainerhub

# Verify database is accessible from app pod
kubectl exec -it deployment/brainerhub -n brainerhub -- \
    sh -c "nc -zv postgres-service 5432"
```

### Image Pull Issues

```bash
# Check if ACR secret exists
kubectl get secret acr-secret -n brainerhub

# Verify ACR credentials
ACR_SERVER=$(pulumi stack output acrLoginServerOutput)
az acr credential show --name ${ACR_SERVER%.azurecr.io}
```

### Service Not Accessible

```bash
# Check service
kubectl get service brainerhub-service -n brainerhub

# Check if pods are ready
kubectl get pods -n brainerhub -l app=brainerhub

# Check service endpoints
kubectl get endpoints brainerhub-service -n brainerhub
```

### Application Not Starting

```bash
# Check application logs
kubectl logs -f deployment/brainerhub -n brainerhub

# Check if database is initialized
kubectl exec -it deployment/brainerhub -n brainerhub -- \
    curl http://localhost:3000/api/health

# Verify environment variables
kubectl exec -it deployment/brainerhub -n brainerhub -- env | grep DB_
```

### Pulumi Issues

```bash
# Check Pulumi stack status
pulumi stack

# View stack outputs
pulumi stack output

# Refresh stack state
pulumi refresh

# View stack history
pulumi stack --show-urns
```

## Scaling

### Scale Application

```bash
# Scale application replicas
kubectl scale deployment brainerhub --replicas=3 -n brainerhub

# Or update in Pulumi
pulumi config set brainerhub-azure:appReplicas 3
pulumi up
```

### Scale AKS Cluster

```bash
# Scale AKS node pool
RESOURCE_GROUP=$(pulumi stack output resourceGroupName)
AKS_NAME=$(pulumi stack output aksClusterName)

az aks scale \
    --resource-group ${RESOURCE_GROUP} \
    --name ${AKS_NAME} \
    --node-count 3
```

## Monitoring

### View Resources

```bash
# View all resources in namespace
kubectl get all -n brainerhub

# View resource usage
kubectl top pods -n brainerhub
kubectl top nodes
```

### Application Metrics

Access the health endpoint to check application status:

```bash
EXTERNAL_IP=$(kubectl get service brainerhub-service -n brainerhub -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
curl http://${EXTERNAL_IP}/api/health
```

## Cleanup

### Delete Kubernetes Resources

```bash
# Delete namespace (deletes all resources in namespace)
kubectl delete namespace brainerhub
```

### Destroy Pulumi Infrastructure

```bash
cd infrastructure

# Destroy all infrastructure
pulumi destroy

# Confirm deletion when prompted
# This will delete:
# - AKS cluster
# - ACR registry
# - Resource Group (and all resources)
```

### Manual Cleanup

If Pulumi destroy doesn't complete:

```bash
# Delete resource group manually
RESOURCE_GROUP=$(pulumi stack output resourceGroupName)
az group delete --name ${RESOURCE_GROUP} --yes --no-wait

# Delete service principal
az ad sp delete --id <CLIENT_ID>
```

## Cost Optimization

### Estimated Costs (West US 2)

- **AKS Cluster** (2 nodes, Standard_DS2_v2): ~$60/month
- **ACR Basic**: ~$5/month
- **Load Balancer**: ~$18/month
- **Storage (10Gi)**: ~$2/month
- **Total**: ~$85/month

### Cost Saving Tips

1. Use smaller node sizes for development
2. Scale down to 1 node when not in use
3. Use Azure Spot Instances for non-production
4. Delete resources when not in use
5. Use Azure Dev/Test pricing if eligible

## Security Best Practices

1. **Use Azure Key Vault** for secrets management
2. **Enable AKS RBAC** (enabled by default in Pulumi)
3. **Use private ACR** for production
4. **Enable network policies** for pod-to-pod communication
5. **Regularly update** Kubernetes and container images
6. **Use HTTPS** with cert-manager for production
7. **Rotate secrets** regularly
8. **Enable Azure Monitor** for logging and monitoring

## Next Steps

1. Set up **Azure Monitor** for application monitoring
2. Configure **Azure Application Gateway** for advanced load balancing
3. Set up **Azure Database for PostgreSQL** for managed database
4. Implement **CI/CD pipeline** with Azure DevOps or GitHub Actions
5. Configure **auto-scaling** based on metrics
6. Set up **backup and disaster recovery**

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Pulumi documentation: https://www.pulumi.com/docs/
3. Review Azure AKS documentation: https://docs.microsoft.com/azure/aks/
4. Check Kubernetes documentation: https://kubernetes.io/docs/

## Additional Resources

- [Pulumi Azure Documentation](https://www.pulumi.com/docs/clouds/azure/)
- [Azure Kubernetes Service Documentation](https://docs.microsoft.com/azure/aks/)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Next.js Deployment Documentation](https://nextjs.org/docs/deployment)

