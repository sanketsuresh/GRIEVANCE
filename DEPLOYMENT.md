# 🚀 Vercel Deployment Guide

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Account**: Connect your repository to Vercel
3. **MongoDB Atlas**: Set up a cloud MongoDB database
4. **OpenAI API Key**: Get from [platform.openai.com](https://platform.openai.com)
5. **Cloudinary Account**: Set up for image uploads
6. **Email Service**: Configure SMTP for notifications

## Step 1: Prepare Your Repository

1. **Push your code to GitHub**:
   ```bash
   git add .
   git commit -m "Prepare for Vercel deployment"
   git push origin main
   ```

2. **Use Node.js 20 or newer**. The repository includes `.nvmrc` and an `engines`
   field so Vercel selects a compatible Node.js version.

3. **Do not commit secrets**. Copy `.env.example` to `.env.local` for local work;
   set the real values in Vercel for production.

## Step 2: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Create a new cluster
3. Get your connection string
4. Replace `<password>` with your database password
5. Add your IP to the whitelist (or use 0.0.0.0/0 for all IPs)

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard

1. **Connect Repository**:
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository
   - Select the repository

2. **Configure Project**:
   - Framework Preset: Next.js
   - Root Directory: `./` (default)
   - Build Command: `npm run build` (default)
   - Output Directory: `.next` (default)
   - Install Command: `npm install` (default)

3. **Set Environment Variables** using the variable names in `.env.example`:
   ```
   MONGODB_URI
   JWT_SECRET
   OPENAI_API_KEY
   OPENAI_CLASSIFIER_MODEL
   CLOUDINARY_CLOUD_NAME
   CLOUDINARY_API_KEY
   CLOUDINARY_API_SECRET
   SMTP_HOST
   SMTP_PORT
   SMTP_USER
   SMTP_PASS
   SMTP_FROM
   ```

   Set each variable for Production, Preview, and Development as appropriate.
   Do not paste secrets into source files or commit `.env.local`.

4. **Deploy**:
   - Click "Deploy"
   - Wait for build to complete

### Option B: Deploy via Vercel CLI

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy**:
   ```bash
   vercel --prod
   ```

4. **Set Environment Variables** (repeat for each variable in `.env.example`):
   ```bash
   vercel env add MONGODB_URI
   vercel env add JWT_SECRET
   vercel env add OPENAI_API_KEY
   vercel env add CLOUDINARY_CLOUD_NAME
   vercel env add CLOUDINARY_API_KEY
   vercel env add CLOUDINARY_API_SECRET
   vercel env add SMTP_HOST
   vercel env add SMTP_PORT
   vercel env add SMTP_USER
   vercel env add SMTP_PASS
   vercel env add SMTP_FROM
   ```

## Step 4: Post-Deployment Setup

1. **Create Admin User**:
   - Run the admin setup script against the production MongoDB database.
   - Use a unique, strong administrator password; never deploy default credentials.

2. **Test Features**:
   - Test complaint filing
   - Test voice recording (if API keys are set)
   - Test image upload (if Cloudinary is configured)
   - Test chatbot (if OpenAI API key is set)

## Environment Variables Explained

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGODB_URI` | MongoDB connection string | ✅ Yes |
| `JWT_SECRET` | Secret for JWT tokens | ✅ Yes |
| `OPENAI_API_KEY` | OpenAI API key for AI features | ❌ No (local fallback available) |
| `OPENAI_CLASSIFIER_MODEL` | OpenAI model used for complaint routing | ❌ No (`gpt-5-mini` default) |
| `CLOUDINARY_*` | Cloudinary credentials for photo uploads | ❌ No (photo upload unavailable) |
| `SMTP_*` | Email server credentials | ❌ No (fallback available) |

## Troubleshooting

### Build Errors
- Check that all dependencies are in `package.json`
- Ensure TypeScript compilation passes locally
- Check for any import errors

### Runtime Errors
- Verify environment variables are set correctly
- Check MongoDB connection string
- Ensure API keys are valid

### Feature Not Working
- **Voice/Image features**: Check OpenAI API key
- **File uploads**: Check Cloudinary credentials
- **Email notifications**: Check SMTP settings

## Security Notes

1. **Change default admin password** after first login
2. **Use strong JWT_SECRET** in production
3. **Restrict MongoDB access** to Vercel IPs
4. **Use environment variables** for all secrets
5. **Enable HTTPS** (automatic with Vercel)

## Performance Optimization

1. **Enable caching** for static assets
2. **Use CDN** for images (Cloudinary)
3. **Optimize images** before upload
4. **Monitor API usage** for OpenAI/Cloudinary

## Support

If you encounter issues:
1. Check Vercel build logs
2. Verify environment variables
3. Test locally first
4. Check browser console for errors
