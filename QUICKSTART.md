# Quick Start Guide - Azure AKS Deployment

This is a quick start guide to deploy BrainerHub to Azure Kubernetes Service using Pulumi.

## Prerequisites Checklist

- [ ] Azure account with active subscription
- [ ] Pulumi account
- [ ] Azure CLI installed and logged in (`az login`)
- [ ] Pulumi CLI installed (`pulumi version`)
- [ ] Docker installed
- [ ] kubectl installed
- [ ] Node.js and npm installed

## Step-by-Step Deployment

### 1. Install Tools (if not already installed)

```bash
# Azure CLI
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# Pulumi CLI
curl -fsSL https://get.pulumi.com | sh

# kubectl (via Azure CLI)
az aks install-cli
```

### 2. Login to Services

```bash
# Login to Azure
az login
az account set --subscription "Your-Subscription-Name"

# Login to Pulumi
pulumi login
```

### 3. Create Service Principal

```bash
# Navigate to project root
cd BrainerHub

# Make script executable
chmod +x scripts/setup-azure-service-principal.sh

# Run script (creates service principal and assigns roles)
./scripts/setup-azure-service-principal.sh brainerhub-rg brainerhub-sp
```

**Save the output:**
- Client ID
- Client Secret

### 4. Setup Infrastructure

```bash
# Navigate to infrastructure directory
cd infrastructure

# Install dependencies
npm install

# Initialize Pulumi stack
pulumi stack init dev

# Configure Pulumi
pulumi config set azure-native:location "West US 2"
pulumi config set brainerhub-azure:clientId <YOUR_CLIENT_ID>
pulumi config set --secret brainerhub-azure:clientSecret <YOUR_CLIENT_SECRET>
```

### 5. Deploy Infrastructure

```bash
# Preview deployment
pulumi preview

# Deploy infrastructure (takes 15-20 minutes)
pulumi up

# Save the outputs:
# - acrLoginServerOutput
# - aksClusterName
# - resourceGroupName
```

### 6. Get AKS Credentials

```bash
# Get outputs
RESOURCE_GROUP=$(pulumi stack output resourceGroupName)
AKS_NAME=$(pulumi stack output aksClusterName)
ACR_SERVER=$(pulumi stack output acrLoginServerOutput)

# Get AKS credentials
az aks get-credentials --resource-group ${RESOURCE_GROUP} --name ${AKS_NAME}

# Verify connection
kubectl get nodes
```

### 7. Build and Push Docker Image

```bash
# Login to ACR
az acr login --name ${ACR_SERVER%.azurecr.io}

# Build and push image
cd ..
chmod +x scripts/build-and-push.sh
./scripts/build-and-push.sh ${ACR_SERVER} latest
```

### 8. Update Kubernetes Deployment

The Pulumi deployment automatically creates the Kubernetes resources. If you need to update the image:

```bash
# Update deployment
kubectl set image deployment/brainerhub \
    brainerhub=${ACR_SERVER}/brainerhub:latest \
    --namespace=brainerhub

# Wait for rollout
kubectl rollout status deployment/brainerhub -n brainerhub
```

### 9. Get Application URL

```bash
# Wait for LoadBalancer IP (takes 2-5 minutes)
kubectl get service brainerhub-service -n brainerhub -w

# Get external IP
EXTERNAL_IP=$(kubectl get service brainerhub-service -n brainerhub -o jsonpath='{.status.loadBalancer.ingress[0].ip}')

echo "Application URL: http://${EXTERNAL_IP}"
```

### 10. Verify Deployment

```bash
# Check pods
kubectl get pods -n brainerhub

# Check services
kubectl get services -n brainerhub

# Test application
curl http://${EXTERNAL_IP}/api/health
curl http://${EXTERNAL_IP}/api/users
```

## Access Your Application

Once the LoadBalancer is provisioned, access your application at:

- **Application**: `http://<EXTERNAL_IP>`
- **Health Check**: `http://<EXTERNAL_IP>/api/health`
- **API**: `http://<EXTERNAL_IP>/api/users`

## Common Commands

### View Logs

```bash
# Application logs
kubectl logs -f deployment/brainerhub -n brainerhub

# PostgreSQL logs
kubectl logs -f deployment/postgres -n brainerhub
```

### Scale Application

```bash
# Scale to 3 replicas
kubectl scale deployment brainerhub --replicas=3 -n brainerhub
```

### Update Application

```bash
# Rebuild and push image
./scripts/build-and-push.sh ${ACR_SERVER} latest

# Restart deployment
kubectl rollout restart deployment/brainerhub -n brainerhub
```

### Delete Everything

```bash
# Delete Kubernetes resources
kubectl delete namespace brainerhub

# Destroy Pulumi infrastructure
cd infrastructure
pulumi destroy
```

## Troubleshooting

### Pods Not Starting

```bash
# Check pod status
kubectl get pods -n brainerhub

# Describe pod
kubectl describe pod <pod-name> -n brainerhub

# View logs
kubectl logs <pod-name> -n brainerhub
```

### Database Connection Issues

```bash
# Check PostgreSQL pod
kubectl get pods -n brainerhub | grep postgres

# Test database connection
kubectl exec -it deployment/brainerhub -n brainerhub -- \
    sh -c "nc -zv postgres-service 5432"
```

### Image Pull Errors

```bash
# Verify ACR secret
kubectl get secret acr-secret -n brainerhub

# Check ACR credentials
az acr credential show --name ${ACR_SERVER%.azurecr.io}
```

## Next Steps

1. Set up a custom domain with Ingress
2. Configure SSL/TLS with cert-manager
3. Set up monitoring with Azure Monitor
4. Configure auto-scaling
5. Set up CI/CD pipeline

## Documentation

For detailed documentation, see:
- [AZURE_DEPLOYMENT.md](./AZURE_DEPLOYMENT.md) - Comprehensive deployment guide
- [infrastructure/README.md](./infrastructure/README.md) - Infrastructure documentation

## Support

If you encounter issues:
1. Check the troubleshooting section in [AZURE_DEPLOYMENT.md](./AZURE_DEPLOYMENT.md)
2. Review Pulumi logs: `pulumi logs`
3. Check Kubernetes events: `kubectl get events -n brainerhub`

