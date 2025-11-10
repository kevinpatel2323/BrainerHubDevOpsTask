import * as pulumi from "@pulumi/pulumi";
import * as azure from "@pulumi/azure";
import * as azurenative from "@pulumi/azure-native";
import * as k8s from "@pulumi/kubernetes";
import * as docker from "@pulumi/docker";

// Configuration
const config = new pulumi.Config();
const projectName = "brainerhub";
const location = config.get("location") || "West US 2";
const nodeCount = config.getNumber("nodeCount") || 2;
const nodeSize = config.get("nodeSize") || "Standard_DC2s_v3"; // Standard_DS2_v2 is a commonly available VM size
const adminUsername = config.get("adminUsername") || "azureuser";

// Resource Group
const resourceGroup = new azure.core.ResourceGroup(`${projectName}-rg`, {
  location: location,
});

// Azure Container Registry
const acr = new azurenative.containerregistry.Registry(`${projectName}acr`, {
  resourceGroupName: resourceGroup.name,
  sku: {
    name: "Basic",
  },
  adminUserEnabled: true,
});

// Get ACR credentials
const acrCredentials = pulumi
  .all([acr.name, resourceGroup.name])
  .apply(([registryName, rgName]) =>
    azurenative.containerregistry.listRegistryCredentials({
      registryName: registryName,
      resourceGroupName: rgName,
    })
  );

const acrLoginServer = acr.loginServer;
const acrAdminUsername = acrCredentials.apply((creds) => creds.username!);
const acrAdminPassword = acrCredentials.apply(
  (creds) => creds.passwords![0].value!
);

// Azure Kubernetes Service
const aks = new azurenative.containerservice.ManagedCluster(
  `${projectName}-aks`,
  {
    resourceGroupName: resourceGroup.name,
    agentPoolProfiles: [
      {
        count: nodeCount,
        vmSize: nodeSize,
        mode: "System",
        name: "agentpool",
        osType: "Linux",
        type: "VirtualMachineScaleSets",
      },
    ],
    dnsPrefix: `${projectName}-dns`,
    enableRBAC: true,
    kubernetesVersion: "1.32.7",
    networkProfile: {
      networkPlugin: "kubenet",
      serviceCidr: "10.0.0.0/16",
      dnsServiceIP: "10.0.0.10",
    },
    servicePrincipalProfile: config.get("clientId")
      ? {
          clientId: config.require("clientId"),
          secret: config.requireSecret("clientSecret"),
        }
      : undefined,
  }
);

// Get AKS credentials
const aksCredentials = pulumi
  .all([aks.name, resourceGroup.name])
  .apply(([clusterName, rgName]) =>
    azurenative.containerservice.listManagedClusterUserCredentials({
      resourceGroupName: rgName,
      resourceName: clusterName,
    })
  );

const kubeconfig = aksCredentials.apply((creds) =>
  Buffer.from(creds.kubeconfigs[0].value, "base64").toString()
);

// Kubernetes Provider
const k8sProvider = new k8s.Provider(`${projectName}-k8s`, {
  kubeconfig: kubeconfig,
});

// Namespace
const namespace = new k8s.core.v1.Namespace(
  `${projectName}-ns`,
  {
    metadata: {
      name: projectName,
    },
  },
  { provider: k8sProvider }
);

// Docker Image
const imageName = pulumi.interpolate`${acrLoginServer}/${projectName}:latest`;

// Build and push Docker image (this will be done via script, but we reference it here)
// For now, we'll assume the image is built and pushed externally
// You can use @pulumi/docker to build and push, but it requires Docker daemon

// ACR Secret for Kubernetes
// Note: We'll create this using kubectl command in the setup process
// For now, we'll create a placeholder that can be updated
const acrSecretData = pulumi
  .all([acrLoginServer, acrAdminUsername, acrAdminPassword])
  .apply(([server, username, password]) => {
    const auth = Buffer.from(`${username}:${password}`).toString("base64");
    const dockerConfig = {
      auths: {
        [server]: {
          username: username,
          password: password,
          auth: auth,
        },
      },
    };
    return Buffer.from(JSON.stringify(dockerConfig)).toString("base64");
  });

const acrSecret = new k8s.core.v1.Secret(
  `${projectName}-acr-secret`,
  {
    metadata: {
      name: "acr-secret",
      namespace: namespace.metadata.name,
    },
    type: "kubernetes.io/dockerconfigjson",
    data: {
      ".dockerconfigjson": acrSecretData,
    },
  },
  { provider: k8sProvider }
);

// PostgreSQL Secret
const dbSecret = new k8s.core.v1.Secret(
  `${projectName}-db-secret`,
  {
    metadata: {
      name: "db-secret",
      namespace: namespace.metadata.name,
    },
    stringData: {
      DB_HOST: config.get("dbHost") || "postgres-service",
      DB_PORT: config.get("dbPort") || "5432",
      DB_USER: config.getSecret("dbUser") || "postgres",
      DB_PASSWORD: config.getSecret("dbPassword") || "postgres",
      DB_NAME: config.get("dbName") || "brainerhub",
      DB_SYNCHRONIZE: config.get("dbSynchronize") || "true",
      DB_LOGGING: config.get("dbLogging") || "false",
      NODE_ENV: "production",
    },
  },
  { provider: k8sProvider }
);

// PostgreSQL Deployment
const postgresDeployment = new k8s.apps.v1.Deployment(
  `${projectName}-postgres`,
  {
    metadata: {
      name: "postgres",
      namespace: namespace.metadata.name,
      labels: {
        app: "postgres",
      },
    },
    spec: {
      replicas: 1,
      selector: {
        matchLabels: {
          app: "postgres",
        },
      },
      template: {
        metadata: {
          labels: {
            app: "postgres",
          },
        },
        spec: {
          containers: [
            {
              name: "postgres",
              image: "postgres:15-alpine",
              ports: [
                {
                  containerPort: 5432,
                },
              ],
              env: [
                {
                  name: "POSTGRES_USER",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_USER",
                    },
                  },
                },
                {
                  name: "POSTGRES_PASSWORD",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_PASSWORD",
                    },
                  },
                },
                {
                  name: "POSTGRES_DB",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_NAME",
                    },
                  },
                },
              ],
              volumeMounts: [
                {
                  name: "postgres-storage",
                  mountPath: "/var/lib/postgresql/data",
                  subPath: "pgdata", // Add this line
                },
              ],
            },
          ],
          volumes: [
            {
              name: "postgres-storage",
              persistentVolumeClaim: {
                claimName: "postgres-pvc",
              },
            },
          ],
        },
      },
    },
  },
  { provider: k8sProvider }
);

// PostgreSQL PVC
const postgresPVC = new k8s.core.v1.PersistentVolumeClaim(
  `${projectName}-postgres-pvc`,
  {
    metadata: {
      name: "postgres-pvc",
      namespace: namespace.metadata.name,
    },
    spec: {
      accessModes: ["ReadWriteOnce"],
      resources: {
        requests: {
          storage: "10Gi",
        },
      },
    },
  },
  { provider: k8sProvider }
);

// PostgreSQL Service
const postgresService = new k8s.core.v1.Service(
  `${projectName}-postgres-service`,
  {
    metadata: {
      name: "postgres-service",
      namespace: namespace.metadata.name,
    },
    spec: {
      selector: {
        app: "postgres",
      },
      ports: [
        {
          port: 5432,
          targetPort: 5432,
        },
      ],
      type: "ClusterIP",
    },
  },
  { provider: k8sProvider }
);

// Next.js Application Deployment
const appDeployment = new k8s.apps.v1.Deployment(
  `${projectName}-app`,
  {
    metadata: {
      name: projectName,
      namespace: namespace.metadata.name,
      labels: {
        app: projectName,
      },
    },
    spec: {
      replicas: config.getNumber("appReplicas") || 2,
      selector: {
        matchLabels: {
          app: projectName,
        },
      },
      template: {
        metadata: {
          labels: {
            app: projectName,
          },
        },
        spec: {
          imagePullSecrets: [
            {
              name: acrSecret.metadata.name,
            },
          ],
          containers: [
            {
              name: projectName,
              image: imageName,
              ports: [
                {
                  containerPort: 3000,
                  name: "http",
                },
              ],
              env: [
                {
                  name: "DB_HOST",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_HOST",
                    },
                  },
                },
                {
                  name: "DB_PORT",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_PORT",
                    },
                  },
                },
                {
                  name: "DB_USER",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_USER",
                    },
                  },
                },
                {
                  name: "DB_PASSWORD",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_PASSWORD",
                    },
                  },
                },
                {
                  name: "DB_NAME",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_NAME",
                    },
                  },
                },
                {
                  name: "DB_SYNCHRONIZE",
                  valueFrom: {
                    secretKeyRef: {
                      name: dbSecret.metadata.name,
                      key: "DB_SYNCHRONIZE",
                    },
                  },
                },
                {
                  name: "NODE_ENV",
                  value: "production",
                },
              ],
              resources: {
                requests: {
                  memory: "256Mi",
                  cpu: "250m",
                },
                limits: {
                  memory: "512Mi",
                  cpu: "500m",
                },
              },
              livenessProbe: {
                httpGet: {
                  path: "/api/health",
                  port: 3000,
                },
                initialDelaySeconds: 30,
                periodSeconds: 10,
              },
              readinessProbe: {
                httpGet: {
                  path: "/api/health",
                  port: 3000,
                },
                initialDelaySeconds: 10,
                periodSeconds: 5,
              },
            },
          ],
        },
      },
    },
  },
  { provider: k8sProvider }
);

// Application Service
const appService = new k8s.core.v1.Service(
  `${projectName}-service`,
  {
    metadata: {
      name: `${projectName}-service`,
      namespace: namespace.metadata.name,
    },
    spec: {
      selector: {
        app: projectName,
      },
      ports: [
        {
          port: 80,
          targetPort: 3000,
          protocol: "TCP",
        },
      ],
      type: "LoadBalancer",
    },
  },
  { provider: k8sProvider }
);

// Ingress (requires NGINX Ingress Controller)
const ingress = new k8s.networking.v1.Ingress(
  `${projectName}-ingress`,
  {
    metadata: {
      name: `${projectName}-ingress`,
      namespace: namespace.metadata.name,
      annotations: {
        "kubernetes.io/ingress.class": "nginx",
        "cert-manager.io/cluster-issuer": "letsencrypt-prod",
      },
    },
    spec: {
      rules: [
        {
          host: config.get("domain") || "",
          http: {
            paths: [
              {
                path: "/",
                pathType: "Prefix",
                backend: {
                  service: {
                    name: `${projectName}-service`,
                    port: {
                      number: 80,
                    },
                  },
                },
              },
            ],
          },
        },
      ],
    },
  },
  { provider: k8sProvider }
);

// Export outputs
export const resourceGroupName = resourceGroup.name;
export const aksClusterName = aks.name;
export const acrLoginServerOutput = acrLoginServer;
export const kubeconfigOutput = kubeconfig;
export const appServiceIP = appService.status.apply(
  (status) => status?.loadBalancer?.ingress?.[0]?.ip || "Pending"
);
export const appServiceName = appService.metadata.name;
export const appServiceNamespace = appService.metadata.namespace;
