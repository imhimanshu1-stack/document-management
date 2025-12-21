#!/bin/bash

# Document Storage Verification and Migration Script
# This script helps verify the centralized document storage setup

set -e  # Exit on error

echo "📁 TaxControl Document Storage Verification"
echo "==========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running from project root
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: Please run this script from the project root directory${NC}"
    exit 1
fi

echo "1️⃣ Checking directory structure..."
if [ -d "documents" ]; then
    echo -e "${GREEN}✅ Documents directory exists${NC}"
    echo "   Location: $(pwd)/documents"
else
    echo -e "${YELLOW}⚠️  Creating documents directory...${NC}"
    mkdir -p documents/2025
    echo -e "${GREEN}✅ Created documents directory${NC}"
fi

echo ""
echo "2️⃣ Checking permissions..."
if [ -w "documents" ]; then
    echo -e "${GREEN}✅ Documents directory is writable${NC}"
else
    echo -e "${YELLOW}⚠️  Fixing permissions...${NC}"
    chmod -R 755 documents
    echo -e "${GREEN}✅ Permissions fixed${NC}"
fi

echo ""
echo "3️⃣ Listing uploaded documents..."
if [ -d "documents/2025" ]; then
    file_count=$(find documents/2025 -type f -name "*.pdf" -o -name "*.docx" -o -name "*.doc" | wc -l | tr -d ' ')
    echo -e "${GREEN}✅ Found $file_count document files in documents/2025/${NC}"
    
    if [ $file_count -gt 0 ]; then
        echo ""
        echo "   Recent files:"
        find documents/2025 -type f \( -name "*.pdf" -o -name "*.docx" -o -name "*.doc" \) -exec ls -lh {} \; | head -5
    fi
else
    echo -e "${YELLOW}⚠️  No 2025 directory found, creating...${NC}"
    mkdir -p documents/2025
fi

echo ""
echo "4️⃣ Checking Docker configuration..."
if [ -f "docker-compose.yml" ]; then
    if grep -q "./documents:/app/documents" docker-compose.yml; then
        echo -e "${GREEN}✅ Docker volume mount configured correctly${NC}"
    else
        echo -e "${RED}❌ Docker volume mount NOT configured${NC}"
        echo "   Add this to your app service in docker-compose.yml:"
        echo "   volumes:"
        echo "     - ./documents:/app/documents"
    fi
else
    echo -e "${YELLOW}⚠️  No docker-compose.yml found${NC}"
fi

echo ""
echo "5️⃣ Checking if Docker containers are running..."
if command -v docker &> /dev/null; then
    if docker ps | grep -q "taxcontrol-app"; then
        echo -e "${GREEN}✅ TaxControl app container is running${NC}"
        
        echo ""
        echo "6️⃣ Verifying container volume mount..."
        if docker exec taxcontrol-app ls /app/documents &> /dev/null; then
            echo -e "${GREEN}✅ Container can access documents directory${NC}"
            
            echo ""
            echo "   Files visible in container:"
            docker exec taxcontrol-app find /app/documents -type f | head -10
        else
            echo -e "${RED}❌ Container cannot access documents directory${NC}"
            echo "   Run: docker-compose down && docker-compose up -d --build"
        fi
    else
        echo -e "${YELLOW}⚠️  TaxControl app container is not running${NC}"
        echo "   Start with: docker-compose up -d"
    fi
else
    echo -e "${YELLOW}⚠️  Docker not installed or not in PATH${NC}"
fi

echo ""
echo "7️⃣ Database verification (optional)..."
if docker ps | grep -q "taxcontrol-mysql"; then
    echo -e "${GREEN}✅ MySQL container is running${NC}"
    
    echo ""
    echo "   To check document paths in database, run:"
    echo "   ${YELLOW}docker exec taxcontrol-mysql mysql -u taxuser -ptaxpass -D taxcontrol -e 'SELECT id, name, fileContent FROM Document LIMIT 5;'${NC}"
else
    echo -e "${YELLOW}⚠️  MySQL container not running${NC}"
fi

echo ""
echo "========================================="
echo -e "${GREEN}✅ Verification complete!${NC}"
echo ""
echo "📝 Summary:"
echo "   - Documents directory: $(pwd)/documents"
echo "   - Current files: $file_count"
echo "   - Docker mount: Check above"
echo ""
echo "🚀 Next steps:"
echo "   1. If Docker mount not configured, restart containers:"
echo "      ${YELLOW}docker-compose down && docker-compose up -d --build${NC}"
echo ""
echo "   2. Test upload:"
echo "      - Login to app at http://localhost:3000"
echo "      - Upload a document"
echo "      - Check: ls -la documents/2025/"
echo ""
echo "   3. Test multi-user access:"
echo "      - Login as different user"
echo "      - Verify you see documents from other users"
echo ""
