# BrainerHub - Infrastructure Documentation

## Overview

This document provides a comprehensive overview of the BrainerHub infrastructure, which is deployed on Microsoft Azure using Pulumi for Infrastructure as Code (IaC). The application is a Next.js web application with a PostgreSQL database, containerized using Docker, and deployed on Azure Kubernetes Service (AKS).

**Live Application**: [http://brainerhub.tachyontechlabs.com/](http://brainerhub.tachyontechlabs.com/)

## Architecture

```
┌───────────────────────────────────────────────────────────────────┐
│                            Azure Cloud                            │
│  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────┐  │
│  │  Azure AKS      │     │  Azure ACR      │     │  Azure SQL  │  │
│  │  (Kubernetes)   │     │  (Container     │     │  Database   │  │
│  │  - Next.js App  │◄───►│   Registry)     │     │             │  │
│  │  - Ingress      │     │  - Docker Images│     └─────────────┘  │
│  │  - Services     │     └─────────────────┘           ▲          │
│  └────────┬────────┘                                   │          │
│           │                                            │          │
│           │  ┌─────────────────────────────────────────┘          │
│           │  │                                                    │
│           ▼  ▼                                                    │
│  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────┐  │
│  │  Azure VNet     │     │  Azure Key Vault│     │  Monitoring │  │
│  │  - Subnets      │     │  - Secrets      │     │  & Logging  │  │
│  │  - NSGs         │     │  - Certificates │     │             │  │
│  └─────────────────┘     └─────────────────┘     └─────────────┘  │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
```

## Infrastructure as Code with Pulumi

### Key Components

1. **Azure Resource Group**
   - Centralized resource management
   - Logical grouping of all related resources

2. **Azure Container Registry (ACR)**
   - Private Docker container registry
   - Stores and manages Docker images
   - Integrated with AKS for secure image pulls

3. **Azure Kubernetes Service (AKS)**
   - Managed Kubernetes cluster
   - Auto-scaling node pools
   - Integrated monitoring and logging

4. **Azure Database for PostgreSQL**
   - Managed PostgreSQL database service
   - High availability and automatic backups
   - Secure network configuration

5. **Azure Virtual Network (VNet)**
   - Isolated network environment
   - Subnets for different tiers
   - Network security groups (NSGs) for traffic control

### Pulumi Implementation

The infrastructure is defined in TypeScript using Pulumi. Key implementation details:

- **Stack Configuration**: Environment-specific settings are managed through Pulumi stack configuration
- **Resource Dependencies**: Proper dependency management between resources
- **Secrets Management**: Sensitive values are stored securely using Pulumi's secrets management
- **Outputs**: Important values like endpoints and connection strings are exported for easy access

## Deployment Pipeline

1. **Code Commit**
   - Changes pushed to the main branch.

2. **Build Stage**
   - Docker image is built and optimized
   - Unit and integration tests are run
   - Image is tagged and pushed to Azure Container Registry

3. **Infrastructure Deployment**
   - Pulumi is used to provision/update Azure resources
   - Changes are previewed before application
   - Rollback strategy in place for failed deployments

4. **Application Deployment**
   - Kubernetes manifests are applied
   - Zero-downtime deployment using rolling updates
   - Health checks ensure service availability

## Security Considerations

- **Network Security**
  - Private networking between services
  - NSG rules to restrict traffic
  - Private endpoints where applicable

- **Secrets Management**
  - Environment variables for configuration
  - Azure Key Vault integration for sensitive data
  - Kubernetes secrets encrypted at rest

- **Compliance**
  - Azure security best practices
  - Regular security scanning of container images
  - Automated vulnerability scanning

## Monitoring and Logging

- **Azure Monitor**
  - Application performance monitoring
  - Infrastructure metrics
  - Alerting and notifications

- **Log Analytics**
  - Centralized logging
  - Query and analyze logs
  - Custom dashboards

## Scaling

- **Horizontal Pod Autoscaler (HPA)**
  - Automatic scaling based on CPU/memory usage
  - Custom metrics support

- **Cluster Autoscaler**
  - Automatic node scaling
  - Optimized resource utilization

## Backup and Disaster Recovery

- **Database Backups**
  - Automated daily backups
  - Point-in-time restore
  - Geo-redundant storage

- **Disaster Recovery**
  - Multi-region deployment option
  - Infrastructure as Code for quick recovery
  - Regular backup testing

## Cost Optimization

- **AKS**
  - Spot instances for non-critical workloads
  - Right-sizing of node pools
  - Auto-shutdown for development environments

- **Storage**
  - Appropriate storage classes
  - Lifecycle management policies
  - Cleanup of unused resources

## Local Development

For local development, the application can be run using Docker Compose:

```bash
docker-compose up -d
```

This starts:
- Next.js development server
- PostgreSQL database
- Database management tools (optional)


## Next Steps

- [ ] Implement CI/CD with GitHub Actions / Jenkins / Other CI/CD tools
- [ ] Add service mesh for advanced traffic management
- [ ] Set up monitoring dashboards
- [ ] Implement backup and restore procedures


