# 📁 Document Storage Centralization Fix

## Problem Identified

Documents were appearing in different locations for different users because:

1. **Docker Container Isolation**: Each Docker container had its own ephemeral filesystem
2. **No Volume Mount**: The `documents/` directory was not persisted outside containers
3. **Container Restarts**: Files were lost or separated when containers restarted
4. **Multiple Instances**: If running multiple containers, each had separate storage

## Root Cause

The application code was **already centralized** (storing all files in `documents/{year}/`), but:
- The Dockerfile didn't mount the documents directory
- Docker-compose.yml didn't have an app service with volume mounts
- Files were stored inside container's ephemeral filesystem

## Solution Implemented

### 1. Updated `docker-compose.yml`

Added app service with volume mount:
```yaml
app:
  build:
    context: .
    dockerfile: Dockerfile
  container_name: taxcontrol-app
  restart: always
  ports:
    - "3000:3000"
  environment:
    - NODE_ENV=production
    - DATABASE_URL=mysql://taxuser:taxpass@mysql:3306/taxcontrol
  volumes:
    # Mount the documents directory to persist files
    - ./documents:/app/documents
  depends_on:
    mysql:
      condition: service_healthy
```

### 2. Updated `Dockerfile`

Added node_modules copy and documents directory creation:
```dockerfile
# Copy node_modules to production image
COPY --from=base /app/node_modules ./node_modules

# Create documents directory for file uploads
# This will be mounted as a volume in docker-compose
RUN mkdir -p /app/documents
```

## How It Works Now

### File Storage Architecture

```
Project Root
├── documents/              ← Shared across all users
│   ├── 2024/
│   │   ├── file1.pdf
│   │   └── file2.docx
│   └── 2025/
│       ├── 1765997213402-Document.pdf
│       └── 1766249854711-Invoice.pdf
└── (app code)
```

### Upload Flow

1. **User uploads document** → API receives file
2. **File saved to**: `{project-root}/documents/{year}/{timestamp}-{filename}`
3. **Database stores**: `documents/2025/filename.pdf` (relative path)
4. **Volume mount**: Host `./documents` → Container `/app/documents`
5. **All users access**: Same physical files via shared volume

### Database Schema

```sql
Document Table:
- fileContent: "documents/2025/1765997213402-Document.pdf"
- userId: "user-id-here" (for tracking who uploaded)
```

**Note**: `userId` is stored for audit purposes, NOT for filtering access. All users see all documents.

## Deployment Instructions

### For Docker Deployment (Recommended)

```bash
# 1. Stop existing containers
docker-compose down

# 2. Ensure documents directory exists on host
mkdir -p documents/2025

# 3. Set proper permissions
chmod -R 755 documents

# 4. Rebuild and start with new configuration
docker-compose up -d --build

# 5. Verify volume mount
docker exec taxcontrol-app ls -la /app/documents
```

### For Local Development (npm)

```bash
# No changes needed - already works correctly
npm run dev
# or
npm run build && npm start
```

### Verification Steps

1. **Check container logs**:
   ```bash
   docker logs taxcontrol-app
   ```

2. **Verify documents directory is mounted**:
   ```bash
   docker exec taxcontrol-app ls -la /app/documents/2025
   ```

3. **Test upload from User A**:
   - Login as User A
   - Upload a document
   - Check `./documents/2025/` on host machine

4. **Test access from User B**:
   - Login as User B
   - Navigate to documents page
   - Should see document uploaded by User A

5. **Verify database paths**:
   ```bash
   docker exec taxcontrol-mysql mysql -u taxuser -ptaxpass -D taxcontrol \
     -e "SELECT id, name, fileContent FROM Document LIMIT 5;"
   ```

## Important Notes

### ✅ What's Centralized

- **Physical storage**: All files in `./documents/{year}/`
- **Database access**: All users query same database
- **File paths**: Relative paths stored uniformly
- **API endpoints**: No user filtering in GET requests

### ⚠️ What's Tracked (Not Filtered)

- **userId**: Stored for audit trail only
- **user relation**: Used to show "Created by: John Doe"
- **Does NOT filter**: All users still see all documents

### 🔒 Security Considerations

Since all users see all documents, ensure:
1. Only authorized users have accounts
2. Role-based access controls are implemented
3. Authentication middleware is active
4. API endpoints require valid JWT tokens

## Troubleshooting

### Issue: Documents still appearing separately

**Check**:
```bash
# 1. Verify you're using docker-compose
docker ps | grep taxcontrol

# 2. Check volume mount
docker inspect taxcontrol-app | grep -A 10 Mounts

# 3. Verify all containers use same mount
docker-compose exec app pwd
docker-compose exec app ls /app/documents
```

**Solution**: Restart with new configuration
```bash
docker-compose down -v  # Remove volumes
docker-compose up -d --build
```

### Issue: Permission denied errors

**Fix permissions**:
```bash
sudo chown -R $USER:$USER ./documents
chmod -R 755 ./documents
```

### Issue: Files not persisting after restart

**Verify volume mount**:
```bash
docker-compose down
ls -la ./documents/2025/  # Files should still be here
docker-compose up -d
```

## Migration Steps (If Already Deployed)

If you already have documents scattered across multiple locations:

1. **Stop all running containers**:
   ```bash
   docker-compose down
   ```

2. **Consolidate existing files**:
   ```bash
   # Find all document files in containers (if still accessible)
   docker run --rm -v taxcontrol_data:/data alpine find /data -name "*.pdf"
   
   # Move them to ./documents/2025/
   mv /path/to/old/files/* ./documents/2025/
   ```

3. **Update database paths** (if needed):
   ```sql
   -- Check current paths
   SELECT id, name, fileContent FROM Document;
   
   -- Update incorrect paths if necessary
   UPDATE Document 
   SET fileContent = CONCAT('documents/2025/', SUBSTRING_INDEX(fileContent, '/', -1))
   WHERE fileContent NOT LIKE 'documents/%';
   ```

4. **Redeploy with new configuration**:
   ```bash
   docker-compose up -d --build
   ```

## Summary

The fix ensures that:
✅ All documents stored in single centralized location: `./documents/{year}/`
✅ Docker volume mounts this directory to persist across restarts
✅ All users access same physical files
✅ No user-specific directories created
✅ Files survive container restarts and rebuilds

**Key Change**: Added volume mount `./documents:/app/documents` in docker-compose.yml

This aligns the Docker deployment with the local development behavior where all files are naturally shared.
