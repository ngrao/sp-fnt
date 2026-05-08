# QA Environment Setup - SamePage Frontend

This guide provides comprehensive instructions for setting up the QA/Staging environment for the SamePage Frontend application.

## Overview

The QA environment is deployed from the `staging` branch and runs alongside the DEV environment on the same EC2 server with different ports and process names.

**Environment Mapping:**
- `development` branch → DEV environment → Port 3000
- `staging` branch → QA environment → Port 4002
- `main` branch → Production environment

## Prerequisites

Before proceeding, ensure you have:

1. AWS EC2 instance (Amazon Linux 2023) already set up for DEV environment
2. Node.js 18.x installed on the server
3. PM2 installed globally on the server
4. SSH access to the deployment server
5. GitLab project with CI/CD pipelines enabled
6. Domain configured (qa.samepage.com.au)
7. SSL certificates from Let's Encrypt already in place

## GitLab CI/CD Variables

Add these variables in GitLab: **Settings** → **CI/CD** → **Variables**

### Required Variables

| Variable Name | Description | Example Value |
|--------------|-------------|---------------|
| `DEPLOY_SERVER_QA` | QA server hostname or IP | `qa.samepage.com.au` or `172.31.7.140` |
| `DEPLOY_USER_QA` | SSH user for deployment | `ec2-user` |
| `DEPLOY_PATH_FRONTEND_QA` | Deployment directory path | `/home/ec2-user/samepage-frontend-qa` |

**Note:** The SSH private key is embedded directly in the `.gitlab-ci.yml` file.

## Server Setup

### 1. Create Deployment Directory

SSH into your server and create the frontend QA directory:

```bash
ssh ec2-user@qa.samepage.com.au
cd /home/ec2-user
mkdir -p samepage-frontend-qa
cd samepage-frontend-qa
```

### 2. Create Environment File

Create a `.env.local` file in the QA directory:

```bash
nano .env.local
```

Add the following environment variables:

```env
# API Configuration
NEXT_PUBLIC_API_URL=https://qa.samepage.com.au/api

# Environment
NODE_ENV=production
NEXT_PUBLIC_ENV=qa

# Optional: Analytics, monitoring, etc.
# NEXT_PUBLIC_GA_ID=your-ga-id
# NEXT_PUBLIC_SENTRY_DSN=your-sentry-dsn
```

**Important:** 
- Frontend uses `.env.local` for Next.js environment variables
- All public variables must be prefixed with `NEXT_PUBLIC_`
- The API URL should point to your backend QA endpoint

### 3. Verify PM2 Installation

Check if PM2 is installed:

```bash
pm2 --version
```

If not installed, install it globally:

```bash
sudo npm install -g pm2
```

### 4. Configure PM2 Startup

Ensure PM2 starts on server reboot:

```bash
pm2 startup
# Run the command it outputs
pm2 save
```

## Nginx Configuration

The Nginx configuration should already be set up from the backend QA deployment. Verify it includes:

```nginx
server {
    listen 443 ssl;
    server_name qa.samepage.com.au;

    ssl_certificate /etc/letsencrypt/live/qa.samepage.com.au/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/qa.samepage.com.au/privkey.pem;

    # Frontend QA (Next.js)
    location / {
        proxy_pass http://localhost:4002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Backend QA API
    location /api/ {
        proxy_pass http://localhost:4001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# HTTP to HTTPS redirect
server {
    listen 80;
    server_name qa.samepage.com.au;
    return 301 https://$server_name$request_uri;
}
```

Test and reload Nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## GitLab Pipeline Configuration

The `.gitlab-ci.yml` file includes:

### Stages
- `build` - Install dependencies and build Next.js application
- `test` - Run tests (if configured)
- `deploy-qa` - Deploy to QA environment from `staging` branch
- `deploy-dev` - Deploy to DEV environment from `development` branch
- `deploy-production` - Deploy to production from `main` branch

### QA Deployment Jobs

#### `deploy_qa`
- **Triggers on:** Push to `staging` branch
- **Actions:**
  1. Sync files to QA server (excluding node_modules, .git, .env, .next)
  2. Install dependencies (`npm ci`)
  3. Build Next.js application (`npm run build`)
  4. Restart PM2 process: `samepage-frontend-qa`
  5. Health check

#### `stop_qa`
- **Triggers on:** Manual action
- **Actions:** Stop the QA PM2 process

## Deployment Workflow

### First-Time Setup Deployment

1. **Set GitLab CI/CD variables** (as listed above)

2. **Create the deployment directory on the server:**
   ```bash
   ssh ec2-user@qa.samepage.com.au
   mkdir -p /home/ec2-user/samepage-frontend-qa
   ```

3. **Create `.env.local` file** on the server (see step 2 above)

4. **Push to staging branch:**
   ```bash
   git checkout staging
   git push origin staging
   ```

5. **Monitor the pipeline** in GitLab UI

6. **Verify deployment:**
   ```bash
   ssh ec2-user@qa.samepage.com.au
   pm2 status
   pm2 logs samepage-frontend-qa
   ```

7. **Test the application:**
   ```bash
   curl https://qa.samepage.com.au
   ```

### Subsequent Deployments

Simply push changes to the `staging` branch:

```bash
git checkout staging
git merge development  # or make changes directly
git push origin staging
```

The CI/CD pipeline will automatically:
1. Build the application
2. Run tests (if configured)
3. Deploy to the QA server
4. Restart the PM2 process

## Manual Operations

### Start/Restart Frontend QA

```bash
ssh ec2-user@qa.samepage.com.au
cd /home/ec2-user/samepage-frontend-qa
pm2 restart samepage-frontend-qa
```

### Stop Frontend QA

```bash
ssh ec2-user@qa.samepage.com.au
pm2 stop samepage-frontend-qa
```

### View Logs

```bash
ssh ec2-user@qa.samepage.com.au
pm2 logs samepage-frontend-qa
pm2 logs samepage-frontend-qa --lines 100
```

### Check Status

```bash
ssh ec2-user@qa.samepage.com.au
pm2 status
pm2 info samepage-frontend-qa
```

### Rebuild Application

```bash
ssh ec2-user@qa.samepage.com.au
cd /home/ec2-user/samepage-frontend-qa
npm ci
npm run build
pm2 restart samepage-frontend-qa
```

## Monitoring

### Key Metrics to Monitor

1. **PM2 Process Status**
   ```bash
   pm2 status samepage-frontend-qa
   ```

2. **Memory Usage**
   ```bash
   pm2 monit
   ```

3. **Application Logs**
   ```bash
   pm2 logs samepage-frontend-qa --lines 50
   ```

4. **Server Resources**
   ```bash
   top
   df -h
   free -m
   ```

### Health Checks

1. **Frontend is accessible:**
   ```bash
   curl -I https://qa.samepage.com.au
   ```

2. **Next.js is running:**
   ```bash
   curl http://localhost:4002
   ```

3. **PM2 process is online:**
   ```bash
   pm2 describe samepage-frontend-qa
   ```

## Troubleshooting

### Application Not Starting

1. **Check PM2 logs:**
   ```bash
   pm2 logs samepage-frontend-qa --err
   ```

2. **Verify environment variables:**
   ```bash
   cat /home/ec2-user/samepage-frontend-qa/.env.local
   ```

3. **Check if build succeeded:**
   ```bash
   ls -la /home/ec2-user/samepage-frontend-qa/.next/
   ```

4. **Restart the process:**
   ```bash
   pm2 delete samepage-frontend-qa
   cd /home/ec2-user/samepage-frontend-qa
   pm2 start npm --name samepage-frontend-qa -- start
   pm2 save
   ```

### Port Already in Use

Check if another process is using port 4002:

```bash
sudo netstat -tulpn | grep 4002
sudo lsof -i :4002
```

Kill the conflicting process or change the port in `.gitlab-ci.yml` and restart.

### Cannot Access via HTTPS

1. **Check Nginx configuration:**
   ```bash
   sudo nginx -t
   cat /etc/nginx/conf.d/samepage-qa.conf
   ```

2. **Verify SSL certificates:**
   ```bash
   sudo ls -la /etc/letsencrypt/live/qa.samepage.com.au/
   ```

3. **Check Nginx logs:**
   ```bash
   sudo tail -f /var/log/nginx/error.log
   ```

4. **Reload Nginx:**
   ```bash
   sudo systemctl reload nginx
   ```

### API Calls Failing

1. **Verify NEXT_PUBLIC_API_URL:**
   ```bash
   grep NEXT_PUBLIC_API_URL /home/ec2-user/samepage-frontend-qa/.env.local
   ```

2. **Test backend API directly:**
   ```bash
   curl https://qa.samepage.com.au/api/health
   ```

3. **Check browser console** for CORS or network errors

4. **Rebuild with correct environment:**
   ```bash
   cd /home/ec2-user/samepage-frontend-qa
   npm run build
   pm2 restart samepage-frontend-qa
   ```

### Deployment Failed in GitLab CI

1. **Check GitLab CI/CD variables are set correctly**

2. **Verify SSH connectivity:**
   ```bash
   ssh ec2-user@qa.samepage.com.au "echo 'Connection successful'"
   ```

3. **Check deployment directory exists:**
   ```bash
   ssh ec2-user@qa.samepage.com.au "ls -la /home/ec2-user/samepage-frontend-qa"
   ```

4. **Review pipeline logs in GitLab UI**

### Build Errors

1. **Check Node.js version:**
   ```bash
   node --version  # Should be 18.x
   ```

2. **Clear npm cache and node_modules:**
   ```bash
   cd /home/ec2-user/samepage-frontend-qa
   rm -rf node_modules .next
   npm cache clean --force
   npm ci
   npm run build
   ```

3. **Check for TypeScript errors:**
   ```bash
   npm run build 2>&1 | tee build.log
   ```

## Port Configuration

| Environment | Application | Port |
|------------|-------------|------|
| DEV | Frontend | 3000 |
| DEV | Backend | 4000 |
| QA | Frontend | 4002 |
| QA | Backend | 4001 |

**Note:** Next.js default port is 3000. The QA environment uses port 4002 to avoid conflicts with DEV.

To change the port, modify the PM2 start command in `.gitlab-ci.yml`:

```yaml
pm2 start npm --name samepage-frontend-qa -- start -- -p 4002
```

## Security Considerations

1. **Environment Variables:** Never commit `.env.local` files to Git
2. **SSH Keys:** Rotate SSH keys periodically
3. **SSL Certificates:** Ensure Let's Encrypt auto-renewal is configured
4. **Firewall Rules:** Only expose necessary ports (80, 443, 22)
5. **Dependencies:** Regularly update dependencies for security patches

## Next Steps

After successful QA deployment:

1. Test all application features thoroughly
2. Verify API integration with backend QA
3. Check SSL certificate validity
4. Monitor PM2 logs for any errors
5. Set up monitoring/alerting (optional)
6. Document any environment-specific configurations
7. Create a promotion workflow from QA → Production

## Useful Commands Reference

```bash
# SSH into QA server
ssh ec2-user@qa.samepage.com.au

# Navigate to QA directory
cd /home/ec2-user/samepage-frontend-qa

# View all PM2 processes
pm2 status

# View specific process details
pm2 info samepage-frontend-qa

# View logs (live)
pm2 logs samepage-frontend-qa

# View last 100 log lines
pm2 logs samepage-frontend-qa --lines 100

# Restart application
pm2 restart samepage-frontend-qa

# Stop application
pm2 stop samepage-frontend-qa

# Delete PM2 process
pm2 delete samepage-frontend-qa

# Save PM2 process list
pm2 save

# Rebuild application
npm ci && npm run build

# Test local frontend
curl http://localhost:4002

# Test via Nginx
curl https://qa.samepage.com.au

# Check Nginx status
sudo systemctl status nginx

# Reload Nginx
sudo systemctl reload nginx

# View Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

## Support

If you encounter issues not covered in this guide:

1. Check GitLab CI/CD pipeline logs
2. Review PM2 application logs
3. Check Nginx error logs
4. Verify all environment variables are set correctly
5. Ensure server has sufficient resources (disk space, memory)

---

**Last Updated:** January 2025
**Environment:** QA/Staging
**Server:** AWS EC2 (Amazon Linux 2023)
**Framework:** Next.js 15.5.3
