# Dockerfile

# 1. Base Image: Use an official Node.js image.
# Using 'alpine' for a smaller image size.
FROM node:20-alpine AS base

# 2. Set Working Directory
WORKDIR /app

# 3. Install Dependencies
# Copy package.json and package-lock.json
COPY package*.json ./
# Install dependencies
RUN npm install

# 4. Copy App Code
COPY . .

# 5. Build the App
# Set production environment
ENV NODE_ENV=production
# Build the Next.js app
RUN npm run build

# 6. Production Image
# Use a smaller, more secure base image for the final image
FROM node:20-alpine AS production

WORKDIR /app

# Copy the built app from the 'base' stage
COPY --from=base /app/.next ./.next
COPY --from=base /app/public ./public
COPY --from=base /app/package.json ./package.json
COPY --from=base /app/node_modules ./node_modules

# Create documents directory for file uploads
# This will be mounted as a volume in docker-compose
RUN mkdir -p /app/documents

# 7. Expose Port and Start Command
# Next.js runs on port 3000 by default
EXPOSE 3000
# Command to start the app
CMD ["npm", "run", "start"]
