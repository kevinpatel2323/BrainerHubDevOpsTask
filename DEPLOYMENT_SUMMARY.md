# Deployment Summary - BrainerHub on Azure AKS

## Overview

This document summarizes the deployment of BrainerHub Next.js application to Microsoft Azure using Docker containers and Kubernetes (AKS) orchestration with Pulumi infrastructure-as-code.

## Architecture

### Infrastructure Components

1. **Azure Resource Group**: Logical container for all resources
2. **Azure Container Registry (ACR)**: Stores Docker images
3. **Azure Kubernetes Service (AKS)**: Managed Kubernetes cluster
4. **Kubernetes Resources**:
   - Namespace: `brainerhub`
   - PostgreSQL Deployment: Database server with persistent storage
   - Next.js Application Deployment: Main application with multiple replicas
   - Services: LoadBalancer for external access
   - Secrets: Database credentials and ACR authentication
   - Persistent Volume Claims: Database storage

### Network Architecture

```
Internet
    ↓
Azure Load Balancer (Public IP)
    ↓
Kubernetes Service (LoadBalancer type)
    ↓
Next.js Pods (2+ replicas)
    ↓
PostgreSQL Pod (1 replica, persistent storage)
```

## Deployment Process

### Phase 1: Infrastructure Setup

1. **Create Service Principal**
   - Azure AD application with Contributor and Network Contributor roles
   - Used by AKS to interact with Azure resources

2. **Configure Pulumi**
   - Set Azure location, service principal credentials
   - Configure database and application settings

3. **Deploy Infrastructure**
   - Resource Group
   - Azure Container Registry (ACR)
   - Azure Kubernetes Service (AKS) with 2 nodes
   - Kubernetes namespace and base resources

### Phase 2: Application Deployment

1. **Build Docker Image**
   - Build Next.js application with Docker
   - Tag image with ACR login server

2. **Push to ACR**
   - Authenticate with ACR
   - Push Docker image to registry

3. **Deploy to Kubernetes**
   - Create PostgreSQL deployment and service
   - Create Next.js application deployment
   - Create LoadBalancer service for external access
   - Configure health checks and probes

### Phase 3: Access and Verification

1. **Get LoadBalancer IP**
   - Wait for Azure to provision public IP (2-5 minutes)
   - Retrieve external IP address

2. **Verify Deployment**
   - Check pod status
   - Test health endpoint
   - Verify database connection
   - Test API endpoints

## Key Features

### Scalability

- **Horizontal Pod Autoscaling**: Can scale application pods based on metrics
- **Node Scaling**: Can scale AKS cluster nodes as needed
- **Load Balancing**: Azure Load Balancer distributes traffic across pods

### Reliability

- **Multiple Replicas**: Application runs with 2+ replicas for high availability
- **Health Checks**: Liveness and readiness probes ensure pod health
- **Persistent Storage**: Database data persists across pod restarts
- **Auto-restart**: Kubernetes automatically restarts failed pods

### Security

- **RBAC**: Role-based access control enabled in AKS
- **Secrets Management**: Sensitive data stored in Kubernetes secrets
- **Private Registry**: ACR stores images privately
- **Network Policies**: Can be configured for pod-to-pod communication

### Monitoring

- **Health Endpoints**: `/api/health` endpoint for monitoring
- **Logs**: Kubernetes logs available via `kubectl logs`
- **Metrics**: Can integrate with Azure Monitor for advanced monitoring

## Access URLs

Once deployed, the application is accessible at:

- **Application**: `http://<LOADBALANCER_IP>`
- **Health Check**: `http://<LOADBALANCER_IP>/api/health`
- **API Endpoints**: `http://<LOADBALANCER_IP>/api/users`

## Configuration

### Environment Variables

- `DB_HOST`: PostgreSQL service name (postgres-service)
- `DB_PORT`: PostgreSQL port (5432)
- `DB_USER`: Database user (postgres)
- `DB_PASSWORD`: Database password (from secret)
- `DB_NAME`: Database name (brainerhub)
- `DB_SYNCHRONIZE`: Enable schema synchronization (true for dev)
- `NODE_ENV`: Environment (production)

### Resource Limits

**Application Pods**:
- CPU: 250m request, 500m limit
- Memory: 256Mi request, 512Mi limit

**PostgreSQL Pod**:
- CPU: 250m request, 500m limit
- Memory: 256Mi request, 512Mi limit
- Storage: 10Gi persistent volume

## Cost Estimation

### Monthly Costs (West US 2)

- **AKS Cluster** (2 nodes, Standard_DS2_v2): ~$60/month
- **Azure Container Registry Basic**: ~$5/month
- **Load Balancer**: ~$18/month
- **Storage (10Gi)**: ~$2/month
- **Total**: ~$85/month

### Cost Optimization

- Use smaller node sizes for development
- Scale down to 1 node when not in use
- Use Azure Spot Instances for non-production
- Delete resources when not in use

## Maintenance

### Updating Application

```bash
# Rebuild and push image
./scripts/build-and-push.sh <ACR_SERVER> latest

# Update deployment
kubectl set image deployment/brainerhub \
    brainerhub=<ACR_SERVER>/brainerhub:latest \
    --namespace=brainerhub

# Monitor rollout
kubectl rollout status deployment/brainerhub -n brainerhub
```

### Scaling

```bash
# Scale application
kubectl scale deployment brainerhub --replicas=3 -n brainerhub

# Scale AKS cluster
az aks scale --resource-group <RG> --name <AKS_NAME> --node-count 3
```

### Backup

```bash
# Backup database
kubectl exec -it deployment/postgres -n brainerhub -- \
    pg_dump -U postgres brainerhub > backup.sql
```

## Troubleshooting

### Common Issues

1. **Pods Not Starting**
   - Check pod logs: `kubectl logs <pod-name> -n brainerhub`
   - Check pod events: `kubectl describe pod <pod-name> -n brainerhub`

2. **Database Connection Issues**
   - Verify PostgreSQL pod is running
   - Check database credentials in secrets
   - Test connectivity from app pod

3. **Image Pull Errors**
   - Verify ACR secret exists
   - Check ACR credentials
   - Ensure image is pushed to ACR

4. **Service Not Accessible**
   - Wait for LoadBalancer IP provisioning
   - Check service endpoints
   - Verify pods are ready

## Next Steps

1. **Set up Custom Domain**
   - Configure DNS to point to LoadBalancer IP
   - Set up Ingress with SSL/TLS

2. **Enable Monitoring**
   - Integrate with Azure Monitor
   - Set up alerts and dashboards

3. **CI/CD Pipeline**
   - Set up GitHub Actions or Azure DevOps
   - Automate build and deployment

4. **Production Hardening**
   - Use Azure Database for PostgreSQL (managed)
   - Enable network policies
   - Set up backup and disaster recovery
   - Configure auto-scaling

5. **Security Enhancements**
   - Use Azure Key Vault for secrets
   - Enable pod security policies
   - Configure network policies
   - Set up SSL/TLS certificates

## Documentation

- [QUICKSTART.md](./QUICKSTART.md) - Quick start guide
- [AZURE_DEPLOYMENT.md](./AZURE_DEPLOYMENT.md) - Detailed deployment guide
- [infrastructure/README.md](./infrastructure/README.md) - Infrastructure documentation

## Support

For issues or questions:
1. Check troubleshooting sections in documentation
2. Review Pulumi and Azure documentation
3. Check Kubernetes logs and events
4. Review Azure resource health in portal

