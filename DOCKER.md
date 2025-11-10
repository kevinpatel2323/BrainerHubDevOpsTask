# Docker Deployment Guide

This guide provides detailed instructions for deploying BrainerHub using Docker.

## Quick Start

### Development Environment

1. **Start all services:**
   ```bash
   docker-compose up -d
   ```

2. **View logs:**
   ```bash
   docker-compose logs -f
   ```

3. **Access the application:**
   - App: http://localhost:3000
   - Health: http://localhost:3000/api/health

### Production Environment

1. **Set environment variables:**
   ```bash
   export DB_USER=your_user
   export DB_PASSWORD=your_password
   export DB_NAME=brainerhub
   ```

2. **Build and start:**
   ```bash
   docker-compose -f docker-compose.prod.yml build
   docker-compose -f docker-compose.prod.yml up -d
   ```

## Docker Architecture

### Multi-Stage Dockerfile

The Dockerfile uses a multi-stage build process:

1. **Dependencies Stage**: Installs all npm dependencies
2. **Builder Stage**: Builds the Next.js application
3. **Runner Stage**: Creates a minimal production image with only necessary files

### Docker Compose Services

#### Development (docker-compose.yml)
- **app**: Next.js application
- **postgres**: PostgreSQL database
- Automatic volume mounting for development
- Health checks enabled

#### Production (docker-compose.prod.yml)
- **app**: Optimized Next.js application
- **postgres**: PostgreSQL database with backups
- Resource limits configured
- Production-optimized settings

## Environment Variables

### Required Variables

```bash
DB_USER=postgres          # Database user
DB_PASSWORD=postgres      # Database password
DB_NAME=brainerhub        # Database name
```

### Optional Variables

```bash
APP_PORT=3000             # Application port
DB_PORT=5432              # Database port
DB_MAX_CONNECTIONS=10     # Connection pool size
DB_CONNECTION_TIMEOUT=5000 # Connection timeout
DB_SYNCHRONIZE=false      # Disable auto-sync in production
DB_LOGGING=false          # Disable query logging
```

## Database Management

### Backup Database

```bash
# Using docker-compose
docker-compose exec postgres pg_dump -U postgres brainerhub > backup.sql

# Using Makefile
make backup-db
```

### Restore Database

```bash
# Using docker-compose
docker-compose exec -T postgres psql -U postgres -d brainerhub < backup.sql

# Using Makefile
make restore-db FILE=backup.sql
```

### Access Database Shell

```bash
# Using docker-compose
docker-compose exec postgres psql -U postgres -d brainerhub

# Using Makefile
make shell-db
```

## Troubleshooting

### Container won't start

1. **Check logs:**
   ```bash
   docker-compose logs app
   docker-compose logs postgres
   ```

2. **Check database connection:**
   ```bash
   docker-compose exec postgres pg_isready -U postgres
   ```

3. **Verify environment variables:**
   ```bash
   docker-compose config
   ```

### Database connection errors

1. **Check if database is ready:**
   ```bash
   docker-compose ps
   ```

2. **Wait for database to be healthy:**
   The app container waits for the database to be healthy before starting.

3. **Check database logs:**
   ```bash
   docker-compose logs postgres
   ```

### Port conflicts

If ports are already in use:

1. **Change ports in docker-compose.yml:**
   ```yaml
   ports:
     - "3001:3000"  # Change host port
   ```

2. **Or stop conflicting services:**
   ```bash
   # Find process using port
   lsof -i :3000
   ```

## Production Best Practices

1. **Use strong passwords:** Never use default passwords in production
2. **Enable SSL:** Configure SSL for database connections
3. **Use secrets management:** Use Docker secrets or environment variable management
4. **Monitor resources:** Set appropriate resource limits
5. **Regular backups:** Schedule regular database backups
6. **Health checks:** Monitor container health
7. **Log aggregation:** Set up log aggregation for production
8. **Update images:** Regularly update base images for security

## Security Considerations

1. **Don't expose database port:** Remove port mapping in production if not needed
2. **Use networks:** Isolate services using Docker networks
3. **Limit resources:** Set CPU and memory limits
4. **Run as non-root:** Containers run as non-root user
5. **Scan images:** Regularly scan Docker images for vulnerabilities
6. **Keep updated:** Regularly update dependencies and base images

## Performance Optimization

1. **Multi-stage builds:** Reduces final image size
2. **Standalone output:** Next.js standalone mode reduces bundle size
3. **Connection pooling:** Database connection pooling configured
4. **Health checks:** Ensures containers are healthy before serving traffic
5. **Resource limits:** Prevents resource exhaustion

## Monitoring

### Health Checks

- **App health:** http://localhost:3000/api/health
- **Database health:** Automatic health checks in Docker Compose

### Logs

```bash
# All logs
docker-compose logs -f

# App logs only
docker-compose logs -f app

# Database logs only
docker-compose logs -f postgres
```

### Container Status

```bash
# List containers
docker-compose ps

# Container stats
docker stats
```

## Scaling

To scale the application:

1. **Horizontal scaling:** Use Docker Swarm or Kubernetes
2. **Load balancer:** Add a load balancer in front of app containers
3. **Database:** Use a managed database service for production
4. **Caching:** Add Redis for caching
5. **CDN:** Use CDN for static assets

## Cleanup

### Stop and remove containers

```bash
docker-compose down
```

### Remove volumes (WARNING: Deletes data)

```bash
docker-compose down -v
```

### Remove images

```bash
docker-compose down --rmi all
```

### Complete cleanup

```bash
make clean
```

