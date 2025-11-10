# BrainerHub - Next.js + TypeORM + PostgreSQL

A simple Next.js application with TypeORM and PostgreSQL integration, fully containerized with Docker for production-ready deployment on Azure Kubernetes Service (AKS).

## Features

- Next.js 14 with TypeScript
- TypeORM for database management
- PostgreSQL database
- RESTful API endpoints
- Sample User entity and CRUD operations
- **Docker containerization** with multi-stage builds
- **Docker Compose** for easy development and production deployment
- **Azure Kubernetes Service (AKS)** deployment with Pulumi
- **Azure Container Registry (ACR)** for Docker images
- Health checks and production optimizations
- **Infrastructure as Code** with Pulumi
- Scalable and production-ready Kubernetes deployment

## Prerequisites

### For Local Development (without Docker):
- Node.js 18+ installed
- PostgreSQL database running
- npm or yarn package manager

### For Docker Deployment:
- Docker 20.10+ installed
- Docker Compose 2.0+ installed

### For Azure Kubernetes Service (AKS) Deployment:
- Azure account with active subscription
- Pulumi account (free tier available)
- Azure CLI installed and configured
- Pulumi CLI installed
- kubectl installed
- Docker installed

## Azure Kubernetes Service (AKS) Deployment

### Quick Start

For detailed instructions, see the [QUICKSTART.md](./QUICKSTART.md) guide.

```bash
# 1. Setup service principal
./scripts/setup-azure-service-principal.sh brainerhub-rg brainerhub-sp

# 2. Configure and deploy infrastructure
cd infrastructure
npm install
pulumi stack init dev
pulumi config set brainerhub-azure:clientId <CLIENT_ID>
pulumi config set --secret brainerhub-azure:clientSecret <CLIENT_SECRET>
pulumi up

# 3. Build and push Docker image
ACR_SERVER=$(pulumi stack output acrLoginServerOutput)
cd ..
./scripts/build-and-push.sh ${ACR_SERVER} latest

# 4. Get application URL
EXTERNAL_IP=$(kubectl get service brainerhub-service -n brainerhub -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
echo "Application URL: http://${EXTERNAL_IP}"
```

### Documentation

- **[QUICKSTART.md](./QUICKSTART.md)** - Quick start guide for AKS deployment
- **[AZURE_DEPLOYMENT.md](./AZURE_DEPLOYMENT.md)** - Comprehensive Azure deployment guide
- **[DEPLOYMENT_SUMMARY.md](./DEPLOYMENT_SUMMARY.md)** - Deployment summary and architecture
- **[infrastructure/README.md](./infrastructure/README.md)** - Infrastructure documentation

## Docker Deployment (Local/Development)

### Quick Start with Docker

1. **Clone the repository and navigate to the project directory:**
   ```bash
   cd BrainerHub
   ```

2. **Start the application with Docker Compose:**
   ```bash
   docker-compose up -d
   ```

3. **View logs:**
   ```bash
   docker-compose logs -f
   ```

4. **Access the application:**
   - Application: [http://localhost:3000](http://localhost:3000)
   - Health check: [http://localhost:3000/api/health](http://localhost:3000/api/health)
   - Initialize database: [http://localhost:3000/api/init-db](http://localhost:3000/api/init-db)

**Note:** The database tables will be created automatically when you first access any API endpoint (like `/api/users` or `/api/health`) because `DB_SYNCHRONIZE=true` is enabled by default in development mode. You can also explicitly trigger initialization by calling `/api/init-db`.

### Docker Commands

Using Makefile (recommended):
```bash
make build      # Build Docker images
make up         # Start containers
make down       # Stop containers
make logs       # View logs
make ps         # Show running containers
make clean      # Stop and remove volumes
make shell-app  # Open shell in app container
make shell-db   # Open PostgreSQL shell
make backup-db  # Backup database
```

Using Docker Compose directly:
```bash
docker-compose build          # Build images
docker-compose up -d          # Start in detached mode
docker-compose down           # Stop and remove containers
docker-compose logs -f        # Follow logs
docker-compose ps             # List containers
docker-compose exec app sh    # Access app container
docker-compose exec postgres psql -U postgres -d brainerhub  # Access database
```

### Production Deployment

1. **Set environment variables:**
   Create a `.env` file or set environment variables:
   ```bash
   DB_USER=your_db_user
   DB_PASSWORD=your_secure_password
   DB_NAME=brainerhub
   APP_PORT=3000
   ```

2. **Build and start production containers:**
   ```bash
   docker-compose -f docker-compose.prod.yml build
   docker-compose -f docker-compose.prod.yml up -d
   ```

3. **View production logs:**
   ```bash
   docker-compose -f docker-compose.prod.yml logs -f
   ```

### Docker Configuration

- **Dockerfile**: Multi-stage build for optimized production image
- **docker-compose.yml**: Development environment with hot reload
- **docker-compose.prod.yml**: Production environment with resource limits
- **.dockerignore**: Excludes unnecessary files from Docker context

### Database Backup and Restore

**Backup:**
```bash
docker-compose exec postgres pg_dump -U postgres brainerhub > backup.sql
```

**Restore:**
```bash
docker-compose exec -T postgres psql -U postgres -d brainerhub < backup.sql
```

Or using Makefile:
```bash
make backup-db
make restore-db FILE=backup.sql
```

## Local Development Setup (without Docker)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env.local` file in the root directory with the following variables:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=postgres
   DB_NAME=brainerhub
   NODE_ENV=development
   ```

3. **Create the database:**
   ```bash
   createdb brainerhub
   ```
   Or use your PostgreSQL client to create a database named `brainerhub`.

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
├── src/
│   ├── data-source.ts       # TypeORM data source configuration
│   ├── entity/              # Database entities
│   │   └── User.ts
│   ├── lib/                 # Utility functions
│   │   └── db.ts            # Database connection helper
│   ├── pages/               # Next.js pages
│   │   ├── api/             # API routes
│   │   │   ├── users/
│   │   │   └── health.ts    # Health check endpoint
│   │   ├── _app.tsx         # App component
│   │   └── index.tsx        # Home page
│   └── migration/           # Database migrations
├── infrastructure/          # Pulumi infrastructure code
│   ├── index.ts            # Main Pulumi infrastructure
│   ├── package.json        # Infrastructure dependencies
│   └── Pulumi.yaml         # Pulumi configuration
├── kubernetes/              # Kubernetes manifests
│   ├── namespace.yaml
│   ├── postgres-*.yaml
│   ├── app-*.yaml
│   └── ingress.yaml
├── scripts/                 # Deployment scripts
│   ├── build-and-push.sh   # Build and push to ACR
│   ├── setup-azure-service-principal.sh
│   └── create-acr-secret.sh
├── Dockerfile               # Multi-stage Docker build
├── docker-compose.yml       # Development Docker Compose
├── docker-compose.prod.yml  # Production Docker Compose
├── .dockerignore            # Docker ignore file
├── Makefile                 # Docker helper commands
├── QUICKSTART.md            # Quick start guide for AKS
├── AZURE_DEPLOYMENT.md      # Azure deployment guide
├── DEPLOYMENT_SUMMARY.md    # Deployment summary
├── .gitignore
├── next.config.js
├── package.json
└── tsconfig.json
```

## API Endpoints

- `GET /api/health` - Health check endpoint
- `GET /api/users` - Get all users
- `POST /api/users` - Create a new user

## Database Migrations

TypeORM is configured with `synchronize: true` in development mode, which automatically syncs your entities with the database. For production, you should use migrations:

```bash
# Generate a migration
npm run migration:generate -- src/migration/InitialMigration

# Run migrations
npm run migration:run

# Revert migrations
npm run migration:revert
```

## Environment Variables

### Development (.env.local)
```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=brainerhub
NODE_ENV=development
```

### Docker/Docker Compose
The docker-compose.yml files use environment variables that can be set in a `.env` file:
```
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=brainerhub
APP_PORT=3000
```

### Production
For production, ensure:
- `NODE_ENV=production`
- `DB_SYNCHRONIZE=false` (use migrations instead)
- Strong database passwords
- Proper firewall rules

## Production Considerations

1. **Database Migrations**: In production, `synchronize` is disabled. Use migrations:
   ```bash
   npm run migration:generate -- src/migration/MigrationName
   npm run migration:run
   ```

2. **Security**:
   - Use strong passwords for database
   - Don't expose database port in production
   - Use environment variables for secrets
   - Enable SSL for database connections in production

3. **Performance**:
   - Database connection pooling is configured
   - Next.js standalone output for optimized Docker images
   - Multi-stage Docker builds for smaller image size

4. **Monitoring**:
   - Health check endpoint: `/api/health`
   - Docker health checks configured
   - Logs available via `docker-compose logs`

## Notes

- The database connection is automatically initialized when API routes are accessed
- In development mode, TypeORM will automatically create/update database tables based on your entities
- In production, always use migrations instead of `synchronize`
- Docker containers include health checks for both app and database
- Database data persists in Docker volumes

