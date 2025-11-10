.PHONY: help build up down restart logs ps clean dev prod-up prod-down

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-15s %s\n", $$1, $$2}'

build: ## Build Docker images
	docker-compose build

up: ## Start development containers
	docker-compose up -d

down: ## Stop and remove containers
	docker-compose down

restart: ## Restart containers
	docker-compose restart

logs: ## View container logs
	docker-compose logs -f

ps: ## Show running containers
	docker-compose ps

clean: ## Stop containers and remove volumes
	docker-compose down -v

dev: ## Start development environment
	docker-compose up

prod-build: ## Build production images
	docker-compose -f docker-compose.prod.yml build

prod-up: ## Start production containers
	docker-compose -f docker-compose.prod.yml up -d

prod-down: ## Stop production containers
	docker-compose -f docker-compose.prod.yml down

prod-logs: ## View production logs
	docker-compose -f docker-compose.prod.yml logs -f

prod-clean: ## Stop production containers and remove volumes
	docker-compose -f docker-compose.prod.yml down -v

shell-app: ## Open shell in app container
	docker-compose exec app sh

shell-db: ## Open PostgreSQL shell
	docker-compose exec postgres psql -U postgres -d brainerhub

backup-db: ## Backup database
	docker-compose exec postgres pg_dump -U postgres brainerhub > backup_$(shell date +%Y%m%d_%H%M%S).sql

restore-db: ## Restore database (usage: make restore-db FILE=backup.sql)
	docker-compose exec -T postgres psql -U postgres -d brainerhub < $(FILE)

