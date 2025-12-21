# 🚀 TaxControl ECSA - Complete Deployment Guide

A comprehensive guide for deploying the TaxControl ECSA document management system to production environments with Docker, MySQL, and various hosting platforms.

## 📋 Table of Contents

- [Quick Start](#quick-start)
- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Docker Deployment](#docker-deployment)
- [Database Setup](#database-setup)
- [Manual Deployment](#manual-deployment)
- [Cloud Deployment Options](#cloud-deployment-options)
- [Production Checklist](#production-checklist)
- [Troubleshooting](#troubleshooting)

## 🚀 Quick Start

### Option 1: Docker Deployment (Recommended)
```bash
# Clone repository
git clone https://github.com/imhimanshu1-stack/document-management.git
cd document-management

# Set up environment
cp .env.example .env
# Edit .env with your configurations

# Deploy with Docker
docker-compose up -d --build

# Setup database schema
docker-compose exec app npx prisma db push

# Access application at http://localhost:3000
```

### Option 2: Manual Node.js Deployment
```bash
# Clone and install
git clone https://github.com/imhimanshu1-stack/document-management.git
cd document-management
npm install

# Configure environment
cp .env.example .env
# Edit .env with your configurations

# Setup database
npx prisma generate
npx prisma db push

# Build and start
npm run build
npm start
```

## 🔧 Prerequisites

### System Requirements
- **Node.js**: 18.x or higher
- **Docker**: 20.x or higher (with Docker Compose)
- **MySQL**: 8.0 or higher
- **Git**: Latest version

### Server Specifications (Production)
- **CPU**: Minimum 2 vCPU, Recommended 4+ vCPU
- **RAM**: Minimum 4 GB, Recommended 8+ GB  
- **Storage**: Minimum 50 GB SSD
- **OS**: Ubuntu 20.04+, RHEL 8+, or any Docker-compatible Linux

### Required Tools Installation
```bash
# Install Node.js (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Docker & Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo curl -L "https://github.com/docker/compose/releases/download/v2.21.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker
```

## 🌍 Environment Setup

### 1. Repository Setup
```bash
# Clone the repository
git clone https://github.com/imhimanshu1-stack/document-management.git
cd document-management

# Create environment file
cp .env.example .env
```

### 2. Environment Configuration
Edit `.env` file with your production values:

```env
# Database Configuration
DATABASE_URL="mysql://taxuser:your_secure_password@localhost:3306/taxcontrol"

# JWT Security
JWT_SECRET="your_super_secure_jwt_secret_change_in_production_2025"

# SMTP Email Configuration  
SMTP_HOST="your-smtp-server.com"
SMTP_PORT=465
SMTP_USER="your-email@domain.com"
SMTP_PASS="your_smtp_password"
SMTP_SECURITY="ssl"
TEST_EMAIL="test@example.com"

# AI Integration
GEMINI_API_KEY="your_gemini_api_key"

# Application URLs
NEXTAUTH_URL="https://your-domain.com"
APP_URL="https://your-domain.com"

# Security
CRON_SECRET="your_secure_random_string_for_cron"
```

## 🐳 Docker Deployment

### Complete Docker Setup with MySQL

#### 1. Create Docker Compose File
Create `docker-compose.yml` in the root directory:

```yaml
version: '3.8'

services:
  # MySQL Database
  mysql:
    image: mysql:8.0
    container_name: taxcontrol-db
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD:-root_secure_password}
      MYSQL_DATABASE: taxcontrol
      MYSQL_USER: taxuser
      MYSQL_PASSWORD: ${MYSQL_PASSWORD:-taxpass_secure}
    volumes:
      - mysql_data:/var/lib/mysql
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    ports:
      - "3306:3306"
    networks:
      - taxcontrol-network
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      timeout: 20s
      retries: 10

  # TaxControl Application
  app:
    build: 
      context: .
      dockerfile: Dockerfile
    container_name: taxcontrol-app
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - DATABASE_URL=mysql://taxuser:${MYSQL_PASSWORD:-taxpass_secure}@mysql:3306/taxcontrol
    volumes:
      - ./uploads:/app/uploads
      - ./.env:/app/.env:ro
    ports:
      - "3000:3000"
    depends_on:
      mysql:
        condition: service_healthy
    networks:
      - taxcontrol-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Nginx Reverse Proxy (Production)
  nginx:
    image: nginx:alpine
    container_name: taxcontrol-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - app
    networks:
      - taxcontrol-network

volumes:
  mysql_data:

networks:
  taxcontrol-network:
    driver: bridge
```

#### 2. Create Production Dockerfile
Create `Dockerfile` in the root directory:

```dockerfile
# Multi-stage build for optimized production image
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the package manager
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build the application
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json

# Install production dependencies including Prisma
RUN npm install prisma @prisma/client

# Create uploads directory
RUN mkdir -p uploads && chown nextjs:nodejs uploads

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

#### 3. Initialize Database Schema
Create `init.sql` for MySQL initialization:

```sql
-- Create database with proper charset
CREATE DATABASE IF NOT EXISTS taxcontrol 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Create user and grant permissions
CREATE USER IF NOT EXISTS 'taxuser'@'%' IDENTIFIED BY 'taxpass_secure';
GRANT ALL PRIVILEGES ON taxcontrol.* TO 'taxuser'@'%';
FLUSH PRIVILEGES;

-- Use the database
USE taxcontrol;

-- Create initial admin user (password: Admin123!)
-- Note: Replace with actual bcrypt hash in production
INSERT IGNORE INTO User (id, name, email, password, role, createdAt) 
VALUES (
  UUID(), 
  'System Administrator', 
  'admin@taxcontrol.com', 
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewUoSemENmhJqQ1G', 
  'Admin', 
  NOW()
);
```

#### 4. Deploy with Docker
```bash
# Create necessary directories
mkdir -p nginx/ssl uploads scripts

# Set secure passwords in environment
export MYSQL_ROOT_PASSWORD="your_root_password_here"
export MYSQL_PASSWORD="your_taxuser_password_here"

# Build and start all services
docker-compose up -d --build

# Wait for MySQL to be ready, then setup schema
sleep 30
docker-compose exec app npx prisma db push

# Create admin user using script
docker-compose exec app node scripts/create-admin.js

# Check service status
docker-compose ps

# View logs
docker-compose logs -f app
```

## 🗄️ Database Setup & Schema Deployment

### Complete Setup Process

#### 1. Create Admin Scripts Directory and Files
```bash
# Create scripts directory
mkdir -p scripts

# Create the admin creation script
cat > scripts/create-admin.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdminUser() {
  try {
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'Admin' }
    });

    if (existingAdmin) {
      console.log('✅ Admin user already exists:', existingAdmin.email);
      return;
    }

    const hashedPassword = bcrypt.hashSync('Admin123!', 12);
    
    const admin = await prisma.user.create({
      data: {
        name: 'System Administrator',
        email: 'admin@taxcontrol.com',
        password: hashedPassword,
        role: 'Admin'
      }
    });

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', admin.email);
    console.log('🔑 Password: Admin123!');
    console.log('⚠️  Please change the password after first login');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdminUser();
EOF

# Make script executable
chmod +x scripts/create-admin.js
```

### MySQL Schema Deployment

#### Option 1: Using Prisma (Recommended)
```bash
# Generate Prisma client
npx prisma generate

# Deploy schema to database
npx prisma db push

# Alternative: Use migrations for production
npx prisma migrate deploy

# View database in Prisma Studio (development)
npx prisma studio
```

#### Option 2: Direct SQL Schema
If you need to deploy the schema manually:

```sql
-- Connect to MySQL
mysql -u taxuser -p taxcontrol

-- Run the complete schema
-- (Generated from: npx prisma db push --preview-feature)

CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `avatar` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Document` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `trackingId` VARCHAR(191) NULL,
    `company` VARCHAR(191) NOT NULL,
    `authority` VARCHAR(191) NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `uploadedAt` DATETIME(3) NOT NULL,
    `summary` TEXT NULL,
    `description` TEXT NULL,
    `activities` JSON NULL,
    `contestaciones` JSON NULL,
    `fileContent` LONGTEXT NULL,
    `userId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `Document_userId_fkey`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Alert` (
    `id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `documentId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Add foreign key constraints
ALTER TABLE `Document` ADD CONSTRAINT `Document_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Alert` ADD CONSTRAINT `Alert_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
```

### Create Initial Users

#### Option 1: Using Dedicated Node.js Script (Recommended)
Create `scripts/create-admin.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdminUser() {
  try {
    // Check if admin user already exists
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'Admin' }
    });

    if (existingAdmin) {
      console.log('✅ Admin user already exists:', existingAdmin.email);
      return;
    }

    // Create new admin user
    const hashedPassword = bcrypt.hashSync('Admin123!', 12);
    
    const admin = await prisma.user.create({
      data: {
        name: 'System Administrator',
        email: 'admin@taxcontrol.com',
        password: hashedPassword,
        role: 'Admin'
      }
    });

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', admin.email);
    console.log('🔑 Password: Admin123!');
    console.log('⚠️  Please change the password after first login');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Allow command line arguments for custom admin details
const args = process.argv.slice(2);
const name = args[0] || 'System Administrator';
const email = args[1] || 'admin@taxcontrol.com';
const password = args[2] || 'Admin123!';

async function createCustomAdmin() {
  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: email }
    });

    if (existingUser) {
      console.log('❌ User with this email already exists:', email);
      return;
    }

    const hashedPassword = bcrypt.hashSync(password, 12);
    
    const admin = await prisma.user.create({
      data: {
        name: name,
        email: email,
        password: hashedPassword,
        role: 'Admin'
      }
    });

    console.log('✅ Admin user created successfully!');
    console.log('👤 Name:', admin.name);
    console.log('📧 Email:', admin.email);
    console.log('🔑 Password:', password);
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Use custom details if provided, otherwise use defaults
if (args.length > 0) {
  createCustomAdmin();
} else {
  createAdminUser();
}
```

Run the script:
```bash
# Create default admin user
node scripts/create-admin.js

# Create custom admin user
node scripts/create-admin.js "John Doe" "john@company.com" "SecurePassword123!"

# Using Docker
docker-compose exec app node scripts/create-admin.js
```

#### Option 2: Quick One-liner Script
```bash
# Using Node.js script
node -e "
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('Admin123!', 12);
console.log('Admin password hash:', hash);
"

# Insert into database
docker-compose exec mysql mysql -u taxuser -p taxcontrol -e "
INSERT INTO User (id, name, email, password, role, createdAt) 
VALUES (UUID(), 'Administrator', 'admin@company.com', 'HASH_FROM_ABOVE', 'Admin', NOW());
"
```

#### Option 3: Interactive Admin Creation Script
Create `scripts/setup-admin.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function setupAdmin() {
  try {
    console.log('🚀 TaxControl Admin Setup');
    console.log('========================\n');

    const name = await askQuestion('Enter admin name (default: System Administrator): ') || 'System Administrator';
    const email = await askQuestion('Enter admin email (default: admin@taxcontrol.com): ') || 'admin@taxcontrol.com';
    const password = await askQuestion('Enter admin password (default: Admin123!): ') || 'Admin123!';

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email }
    });

    if (existingUser) {
      console.log('\n❌ User with this email already exists!');
      const overwrite = await askQuestion('Do you want to update the password? (y/N): ');
      
      if (overwrite.toLowerCase() === 'y') {
        const hashedPassword = bcrypt.hashSync(password, 12);
        await prisma.user.update({
          where: { email: email },
          data: { password: hashedPassword, role: 'Admin' }
        });
        console.log('✅ Admin user password updated successfully!');
      }
    } else {
      const hashedPassword = bcrypt.hashSync(password, 12);
      
      await prisma.user.create({
        data: {
          name: name,
          email: email,
          password: hashedPassword,
          role: 'Admin'
        }
      });
      
      console.log('\n✅ Admin user created successfully!');
    }

    console.log('\n📋 Login Credentials:');
    console.log('📧 Email:', email);
    console.log('🔑 Password:', password);
    console.log('\n⚠️  Please change the password after first login');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

setupAdmin();
```

Run interactive setup:
```bash
node scripts/setup-admin.js
```

## 🔧 Production Configuration

### SSL Certificate & Nginx Setup
Create `nginx/nginx.conf` for production:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream app {
        server app:3000;
    }

    server {
        listen 80;
        server_name your-domain.com;
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl;
        server_name your-domain.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        location / {
            proxy_pass http://app;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

### Environment Variables (Production)
```env
# Production environment template
NODE_ENV=production
DATABASE_URL="mysql://taxuser:SECURE_PASSWORD@production-host:3306/taxcontrol"
JWT_SECRET="super-secure-jwt-secret-minimum-32-characters-production-2025"

# SMTP Configuration
SMTP_HOST="smtp.office365.com"
SMTP_PORT=587
SMTP_USER="noreply@yourcompany.com"
SMTP_PASS="secure_app_password"
SMTP_SECURITY="tls"
TEST_EMAIL="admin@yourcompany.com"

# AI Integration
GEMINI_API_KEY="your_production_gemini_api_key"

# Application URLs
NEXTAUTH_URL="https://taxcontrol.yourcompany.com"
APP_URL="https://taxcontrol.yourcompany.com"

# Security
CRON_SECRET="production-cron-secret-random-string-2025"
```

## ☁️ Cloud Platform Deployment

### AWS Deployment

#### 1. AWS ECS (Elastic Container Service)
```bash
# Install AWS CLI
aws configure

# Create ECR repository
aws ecr create-repository --repository-name taxcontrol

# Get login token
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build and push image
docker build -t taxcontrol .
docker tag taxcontrol:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/taxcontrol:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/taxcontrol:latest

# Create ECS task definition
aws ecs create-service --cluster taxcontrol-cluster --service-name taxcontrol-service --task-definition taxcontrol-task:1 --desired-count 1
```

#### 2. AWS RDS MySQL Setup
```bash
# Create RDS MySQL instance
aws rds create-db-instance \
    --db-instance-identifier taxcontrol-db \
    --db-instance-class db.t3.micro \
    --engine mysql \
    --master-username taxuser \
    --master-user-password YOUR_SECURE_PASSWORD \
    --allocated-storage 20 \
    --vpc-security-group-ids sg-xxxxx \
    --db-name taxcontrol

# Get RDS endpoint
aws rds describe-db-instances --db-instance-identifier taxcontrol-db
```

### Google Cloud Platform (GCP)

#### 1. Cloud Run Deployment
```bash
# Setup GCP CLI
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# Build and push to Container Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/taxcontrol

# Deploy to Cloud Run
gcloud run deploy taxcontrol \
    --image gcr.io/YOUR_PROJECT_ID/taxcontrol \
    --platform managed \
    --region us-central1 \
    --allow-unauthenticated \
    --port 3000 \
    --set-env-vars NODE_ENV=production \
    --set-env-vars DATABASE_URL="mysql://taxuser:password@CLOUD_SQL_IP:3306/taxcontrol"
```

#### 2. Cloud SQL MySQL Setup
```bash
# Create Cloud SQL instance
gcloud sql instances create taxcontrol-db \
    --tier db-f1-micro \
    --region us-central1 \
    --database-version MYSQL_8_0 \
    --root-password YOUR_ROOT_PASSWORD

# Create database and user
gcloud sql databases create taxcontrol --instance taxcontrol-db
gcloud sql users create taxuser --instance taxcontrol-db --password YOUR_USER_PASSWORD
```

### Microsoft Azure

#### 1. Azure Container Instances
```bash
# Login to Azure
az login

# Create resource group
az group create --name taxcontrol-rg --location eastus

# Create container registry
az acr create --resource-group taxcontrol-rg --name taxcontrolregistry --sku Basic

# Build and push image
az acr build --registry taxcontrolregistry --image taxcontrol .

# Deploy container
az container create \
    --resource-group taxcontrol-rg \
    --name taxcontrol-app \
    --image taxcontrolregistry.azurecr.io/taxcontrol \
    --dns-name-label taxcontrol-app \
    --ports 3000 \
    --environment-variables NODE_ENV=production DATABASE_URL="mysql://taxuser:password@SERVER:3306/taxcontrol"
```

#### 2. Azure Database for MySQL
```bash
# Create MySQL server
az mysql server create \
    --resource-group taxcontrol-rg \
    --name taxcontrol-mysql \
    --location eastus \
    --admin-user taxuser \
    --admin-password YOUR_SECURE_PASSWORD \
    --sku-name GP_Gen5_1 \
    --version 8.0

# Create database
az mysql db create \
    --resource-group taxcontrol-rg \
    --server-name taxcontrol-mysql \
    --name taxcontrol
```

### Heroku Deployment

#### Simple Heroku Deploy
```bash
# Install Heroku CLI and login
heroku login

# Create app
heroku create taxcontrol-app

# Add MySQL addon
heroku addons:create jawsdb:kitefin

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET="your_jwt_secret"
heroku config:set SMTP_HOST="your_smtp_host"
heroku config:set SMTP_PORT=465
heroku config:set SMTP_USER="your_email"
heroku config:set SMTP_PASS="your_password"
heroku config:set GEMINI_API_KEY="your_api_key"

# Deploy
git add .
git commit -m "Deploy to Heroku"
git push heroku main

# Run database migrations
heroku run npx prisma db push
```

## 🚨 Security & Performance

### Security Hardening
```bash
# Update system packages
sudo apt-get update && sudo apt-get upgrade -y

# Install fail2ban
sudo apt-get install fail2ban -y

# Configure firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable

# Secure SSH (disable root login)
sudo sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl reload ssh
```

### Database Performance Optimization
```sql
-- Add performance indexes
CREATE INDEX idx_document_userid_status ON Document(userId, status);
CREATE INDEX idx_document_duedate ON Document(dueDate);
CREATE INDEX idx_alert_date_type ON Alert(date, type);
CREATE FULLTEXT INDEX idx_document_search ON Document(name, description);

-- Optimize tables
OPTIMIZE TABLE User;
OPTIMIZE TABLE Document; 
OPTIMIZE TABLE Alert;
```

### Health Check Endpoint
Create `src/app/api/health/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: 'connected'
    });
  } catch (error) {
    return NextResponse.json(
      { status: 'unhealthy', error: 'Database connection failed' },
      { status: 500 }
    );
  }
}
```

## 🔍 Troubleshooting Guide

### Common Issues & Solutions

#### 1. Database Connection Failed
```bash
# Check database container
docker ps | grep mysql
docker logs taxcontrol-db

# Test connection
docker exec -it taxcontrol-db mysql -u taxuser -p

# Fix DATABASE_URL format:
# mysql://username:password@host:port/database
```

#### 2. SMTP Authentication Failed
```bash
# Test SMTP connection
telnet your-smtp-server.com 587

# Common solutions:
# - Enable App Passwords (Gmail/Outlook)
# - Check SMTP credentials and ports
# - Verify SSL/TLS settings (587 for TLS, 465 for SSL)
```

#### 3. Memory Issues
```bash
# Check memory usage
docker stats

# Increase memory limits in docker-compose.yml:
services:
  app:
    deploy:
      resources:
        limits:
          memory: 2G
```

#### 4. Port Already in Use
```bash
# Find process using port
lsof -i :3000

# Kill process
kill -9 PID

# Use different port
docker run -p 3001:3000 taxcontrol:latest
```

#### 5. SSL Certificate Issues
```bash
# Check certificate expiration
openssl x509 -in cert.pem -text -noout | grep "Not After"

# Renew Let's Encrypt certificate
sudo certbot renew
```

### Diagnostic Commands

```bash
# Container logs
docker logs taxcontrol-app --tail 50
docker logs taxcontrol-db --tail 50

# Container shell access
docker exec -it taxcontrol-app sh
docker exec -it taxcontrol-db mysql -u root -p

# System resources
docker stats --no-stream
df -h
free -h

# Network connectivity
docker network ls
docker inspect taxcontrol-network

# Database backup
docker exec taxcontrol-db mysqldump -u taxuser -p taxcontrol > backup.sql

# Database restore
cat backup.sql | docker exec -i taxcontrol-db mysql -u taxuser -p taxcontrol
```

## 📊 Monitoring & Maintenance

### Log Management
```bash
# Configure log rotation
sudo tee /etc/logrotate.d/taxcontrol << EOF
/var/log/taxcontrol/*.log {
    daily
    missingok
    rotate 14
    compress
    notifempty
    create 0644 www-data www-data
}
EOF
```

### Backup Strategy
```bash
#!/bin/bash
# backup.sh - Automated backup script

BACKUP_DIR="/backups/taxcontrol"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="taxcontrol"

mkdir -p $BACKUP_DIR

# Database backup
docker exec taxcontrol-db mysqldump -u taxuser -p$MYSQL_PASSWORD $DB_NAME > $BACKUP_DIR/db_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/db_$DATE.sql

# Keep last 7 days
find $BACKUP_DIR -name "*.sql.gz" -type f -mtime +7 -delete

echo "Backup completed: db_$DATE.sql.gz"
```

### Monitoring Script
```bash
#!/bin/bash
# monitor.sh - System monitoring

echo "🔍 TaxControl System Status"
echo "=========================="

# Container status
echo "📦 Containers:"
docker ps --filter name=taxcontrol --format "table {{.Names}}\t{{.Status}}"

# Resource usage
echo -e "\n💾 Resource Usage:"
docker stats --no-stream --format "{{.Name}}: CPU {{.CPUPerc}} | Memory {{.MemUsage}}" taxcontrol-app taxcontrol-db

# Disk space
echo -e "\n💿 Disk Usage:"
df -h | grep -E "(Filesystem|/dev)"

# Application health
echo -e "\n🏥 Health Check:"
curl -f http://localhost:3000/api/health >/dev/null 2>&1 && echo "✅ Application: Healthy" || echo "❌ Application: Unhealthy"
```

### Update Procedure
```bash
#!/bin/bash
# update.sh - Application update procedure

echo "🚀 Starting TaxControl update..."

# Backup database
./backup.sh

# Pull latest changes
git pull origin main

# Build new image
docker-compose build --no-cache app

# Update containers
docker-compose up -d

# Run migrations
docker-compose exec app npx prisma db push

echo "✅ Update completed successfully"
```

---

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] Server meets minimum requirements (2 vCPU, 4GB RAM, 50GB storage)
- [ ] Docker and Docker Compose installed
- [ ] Environment variables configured in `.env`
- [ ] SSL certificates obtained (Let's Encrypt or commercial)
- [ ] Firewall configured (ports 80, 443, 22)
- [ ] SMTP credentials verified

### Deployment Steps
- [ ] Repository cloned and environment configured
- [ ] Docker Compose services started
- [ ] Database schema deployed with Prisma
- [ ] Initial admin user created
- [ ] Application accessible via domain/IP
- [ ] HTTPS redirect working correctly
- [ ] Email functionality tested

### Post-Deployment
- [ ] Health checks passing
- [ ] Log rotation configured
- [ ] Backup strategy implemented
- [ ] Monitoring scripts installed
- [ ] Security hardening applied
- [ ] Documentation updated with production details

### Ongoing Maintenance
- [ ] Regular security updates scheduled
- [ ] Database backups verified
- [ ] Performance monitoring in place
- [ ] Error alerting configured
- [ ] SSL certificate renewal automated

---

## 🆘 Emergency Recovery

### Application Recovery
```bash
# Quick restart
docker-compose restart app

# Full rebuild and restart
docker-compose down
docker-compose up -d --build

# Check logs for errors
docker logs taxcontrol-app --tail 100
```

### Database Recovery
```bash
# Restore from latest backup
gunzip -c /backups/taxcontrol/db_YYYYMMDD_HHMMSS.sql.gz | docker exec -i taxcontrol-db mysql -u taxuser -p taxcontrol

# Reset database schema
docker-compose exec app npx prisma db push --force-reset
```

This comprehensive deployment guide provides everything needed to deploy TaxControl to production across various platforms with proper security, monitoring, and maintenance procedures.
    *   Construir la imagen de Docker en un entorno de CI/CD o manualmente: `docker build -t mi-registro.empresa.local/taxcontrol-app:staging-v1 .`
    *   Subir la imagen a un registro de contenedores privado (ej. Harbor, JFrog, ACR).
3.  **Desplegar en Staging**: Ejecutar el contenedor en el servidor de pruebas, inyectando las variables de entorno de *staging*.
4.  **Pruebas Funcionales y de Integración**:
    *   Validar el flujo de autenticación contra la base de datos.
    *   Probar la carga de documentos y la extracción de metadatos (validar conectividad con la API de Gemini).
    *   Verificar el envío de correos (notificaciones, invitaciones) a través del servidor SMTP configurado.

### Fase 3: Despliegue en Producción

1.  **Ventana de Mantenimiento**: Programar el despliegue en un horario de bajo impacto.
2.  **Promover Imagen Docker**: Etiquetar la imagen de Docker probada en *staging* como la versión de producción: `docker tag mi-registro.empresa.local/taxcontrol-app:staging-v1 mi-registro.empresa.local/taxcontrol-app:prod-v1.0.0`
3.  **Desplegar en Producción**:
    *   Detener cualquier versión anterior del contenedor.
    *   Hacer `pull` de la nueva imagen desde el registro privado.
    *   Ejecutar el contenedor con las variables de entorno de **producción**.
        ```bash
        docker run -d \
          -p 3000:3000 \
          --env-file /ruta/segura/a/produccion.env \
          --name taxcontrol-prod-container \
          --restart always \
          mi-registro.empresa.local/taxcontrol-app:prod-v1.0.0
        ```
4.  **Configurar Tarea Programada (Cron Job)**:
    *   En un servidor de utilidades o en el mismo anfitrión, configurar un `cron` para que llame al endpoint de notificaciones.
    *   Ejemplo (todos los días a las 9 AM):
        ```bash
        0 9 * * * curl -X GET -H "Authorization: Bearer <VALOR_DE_CRON_SECRET>" http://ip-del-servidor:3000/api/cron/send-notifications
        ```

### Fase 4: Validación y Monitoreo Post-Despliegue

1.  **Pruebas de Humo (Smoke Testing)**: Un usuario clave realiza una prueba rápida del flujo principal (login, ver documento, etc.).
2.  **Monitoreo de Logs**: Revisar los logs del contenedor (`docker logs -f taxcontrol-prod-container`) en busca de errores.
3.  **Monitoreo de Recursos**: Observar el consumo de CPU y RAM del contenedor para asegurar que se mantiene en niveles aceptables.
4.  **Plan de Rollback**: En caso de un error crítico, tener preparado el comando para detener el contenedor actual y redesplegar la versión anterior estable.

---

## 3. Consideraciones de Seguridad y Red

*   **Certificados SSL Internos**: Para habilitar HTTPS en la intranet, se debe configurar un **proxy inverso** (como Nginx o Traefik) delante del contenedor de Docker. Este proxy manejará las peticiones HTTPS, terminando el cifrado con un certificado SSL emitido por la Autoridad de Certificación (CA) interna de la empresa y reenviando el tráfico en HTTP al contenedor de Docker.
*   **Firewall y Segmentación de Red**: El servidor que aloja la aplicación debe estar en una zona de red (DMZ si es necesario, o una VLAN de aplicaciones) con reglas de firewall estrictas. Solo se debe permitir el tráfico entrante en el puerto del proxy (ej. 443) desde segmentos de red autorizados.
*   **Proxy de Salida (Egress Proxy)**: Si la política de seguridad de la empresa no permite acceso directo a internet, las peticiones a la API de Google Gemini deben enrutarse a través de un proxy corporativo. Esto se configura mediante las variables de entorno `HTTP_PROXY` y `HTTPS_PROXY` dentro del contenedor.
*   **Autenticación y Control de Acceso**: La gestión de usuarios y roles se realiza dentro de la aplicación. Para mayor seguridad, se puede integrar con el **Directorio Activo** de la empresa mediante protocolos como SAML u OAuth 2.0. Esto requeriría un desarrollo adicional en la aplicación.

---

## 4. Checklist Operativa de Migración

| Etapa                     | Tarea                                                              | Estado      | Responsable |
| ------------------------- | ------------------------------------------------------------------ | ----------- | ----------- |
| **Fase 1: Análisis**      | Servidor anfitrión provisionado y con Docker instalado.            | `[ ]`       | Infra       |
|                           | Base de datos corporativa identificada y accesible.                | `[ ]`       | Infra/DBA   |
|                           | Refactorización de la capa de datos completada.                    | `[ ]`       | Desarrollo  |
|                           | Bóveda de secretos o método de gestión definido.                   | `[ ]`       | SecOps      |
|                           | Reglas de firewall y proxy de salida configuradas.                 | `[ ]`       | Redes       |
| **Fase 2: Staging**       | Entorno de Staging clonado.                                        | `[ ]`       | Infra       |
|                           | Imagen Docker construida y subida al registro.                     | `[ ]`       | DevOps      |
|                           | Aplicación desplegada en Staging.                                  | `[ ]`       | DevOps      |
|                           | Pruebas funcionales y de integración superadas.                    | `[ ]`       | QA/Usuario  |
| **Fase 3: Producción**    | Ventana de mantenimiento aprobada.                                 | `[ ]`       | G. Proyecto |
|                           | Imagen Docker promovida a producción.                              | `[ ]`       | DevOps      |
|                           | Aplicación desplegada en Producción.                               | `[ ]`       | DevOps      |
|                           | Tarea Cron configurada y verificada.                               | `[ ]`       | Infra       |
| **Fase 4: Post-Despliegue**| Pruebas de humo superadas en producción.                             | `[ ]`       | QA/Usuario  |
|                           | Monitoreo de logs y recursos iniciado.                             | `[ ]`       | Operaciones |
|                           | Documentación de rollback confirmada.                              | `[ ]`       | DevOps      |

---

## 5. FAQ para Administradores de TI

**P1: ¿Por qué usar Docker en lugar de instalar Node.js directamente en el servidor?**
**R:** Docker garantiza un entorno de ejecución idéntico, aislado y portátil. Evita conflictos de dependencias ("funciona en mi máquina"), simplifica las actualizaciones (solo se reemplaza el contenedor) y mejora la seguridad al aislar el proceso de la aplicación del sistema operativo anfitrión.

**P2: ¿Cómo se manejan las actualizaciones de la aplicación?**
**R:** El proceso es el siguiente:
1. El equipo de desarrollo sube una nueva versión del código a Git.
2. Un sistema de CI/CD (o un proceso manual) construye una nueva imagen de Docker con una nueva etiqueta de versión (ej. `v1.1.0`).
3. En el servidor, se detiene el contenedor antiguo y se inicia uno nuevo basado en la imagen actualizada. Docker permite realizar esto con un tiempo de inactividad mínimo.

**P3: La aplicación necesita acceder a la API de Google. ¿Cómo gestionamos esto de forma segura?**
**R:** La conexión a `https://googleapis.com` es saliente por el puerto 443.
*   **Opción A (Preferida):** Configurar un **Proxy de Salida** corporativo que inspeccione el tráfico. La aplicación se configura para usar este proxy a través de las variables de entorno `HTTPS_PROXY`.
*   **Opción B:** Crear una regla de firewall específica en el firewall perimetral que permita el tráfico saliente desde la IP del servidor de la aplicación hacia los rangos de IP de Google, solo por el puerto 443.

**P4: ¿Qué pasa si el contenedor se bloquea o el servidor se reinicia?**
**R:** El comando de Docker incluye la bandera `--restart always`. Esto le indica al demonio de Docker que vigile el contenedor y lo reinicie automáticamente si se detiene por cualquier motivo, incluyendo un reinicio del servidor.

**P5: ¿Cómo se gestionan los backups?**
**R:** Los backups se dividen en dos partes:
1.  **Datos de la Aplicación**: La responsabilidad del backup recae completamente en la **base de datos corporativa** a la que se conecta la aplicación. Se deben seguir las políticas de backup existentes para esa base de datos.
2.  **Aplicación (Contenedor)**: Las imágenes de Docker se versionan y almacenan en el registro privado. No se necesita un backup del contenedor en sí, ya que es efímero y se puede recrear desde la imagen en cualquier momento.

**P6: ¿Cómo podemos escalar la aplicación si la carga de usuarios aumenta?**
**R:**
*   **Escalado Vertical**: Aumentar la CPU y la RAM asignadas al servidor que ejecuta el contenedor.
*   **Escalado Horizontal (Avanzado)**: Configurar un orquestador de contenedores como Kubernetes o Docker Swarm. Esto permite ejecutar múltiples réplicas del contenedor de la aplicación detrás de un balanceador de carga, distribuyendo el tráfico entre ellas. La aplicación está diseñada sin estado (`stateless`), lo que la hace perfectamente compatible con este modelo.
