FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install dependencies required for bcrypt and native modules
RUN apk add --no-cache make gcc g++ python3

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy application source code
COPY . .

# Expose standard API port
EXPOSE 5000

# Run in production mode
ENV NODE_ENV=production
CMD ["npm", "start"]
