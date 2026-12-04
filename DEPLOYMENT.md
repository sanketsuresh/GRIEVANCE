# Vercel Deployment Guide

## Prerequisites

1. A Vercel account and a Git repository containing this application
2. A MongoDB Atlas cluster and database user
3. Optional OpenAI, Cloudinary, and SMTP accounts for those integrations

## 1. Prepare the repository

Use the folder containing this app's `package.json` as the Vercel **Root
Directory**. Do not deploy an unrelated parent/home directory; use a repository
containing only the application or point Vercel at the application folder.

The project already includes `.nvmrc`, a Node.js engine constraint, `vercel.json`,
and the `build`, `start`, `test`, and `seed` npm scripts. Vercel should detect
Next.js automatically. The configured build command is `npm run build`.

## 2. Configure MongoDB Atlas

1. Create a cluster and database user in [MongoDB Atlas](https://cloud.mongodb.com).
2. Copy the Atlas connection string and replace its username, password, and
   database name. Percent-encode special characters in the username/password.
3. Configure Atlas Network Access so the deployment can connect. Use the
   narrowest network access option available for your deployment.

## 3. Configure environment variables

Add these in **Vercel → Project → Settings → Environment Variables**. Configure
Production, Preview, and Development separately; use a separate Atlas database
for previews when possible.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Sign admin session tokens; generate a unique secret, e.g. `openssl rand -base64 32` |
| `ADMIN_NAME` | For seed | Name for the seeded administrator |
| `ADMIN_EMAIL` | For seed | Production admin login email |
| `ADMIN_PASSWORD` | For seed | Unique password, at least 12 characters in production |
| `OPENAI_API_KEY` | No | OpenAI NLP, image and chatbot features; local text rules are used when unavailable |
| `OPENAI_BASE_URL` | No | OpenAI-compatible API endpoint |
| `OPENAI_MODEL` | No | OpenAI model; defaults to `gpt-4o-mini` |
| `CLOUDINARY_CLOUD_NAME` | No | Cloudinary image storage |
| `CLOUDINARY_API_KEY` | No | Cloudinary image storage |
| `CLOUDINARY_API_SECRET` | No | Cloudinary image storage |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Complaint email notifications |

Never commit `.env.local` or paste secret values into source files. `.gitignore`
already excludes local environment files. `.env.example` contains placeholders
for local setup and documentation only.

## 4. Seed the admin and demo records

The seed command is intentionally not part of the Vercel build. Set `MONGODB_URI`,
`ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in a private local `.env.local`
pointing at the intended Atlas database, then run:

```bash
NODE_ENV=production npm run seed
```

This provisions the admin and eight example complaints. In production, the
script requires an explicitly configured admin email and a password of at least
12 characters; it never falls back to the public demo password. Running it again
updates the configured admin password, so protect access to the Atlas URI and
environment file. Setting `NODE_ENV=production` when seeding from your local
machine ensures the production credential checks are applied.

For local development only, omitting the admin variables retains the demo
account `admin@grievancego.in` / `Admin@123`.

## 5. Deploy and verify

1. Import the Git repository into Vercel and set the application folder as its
   Root Directory.
2. Confirm the Next.js framework and `npm run build` settings.
3. Add the environment variables above and deploy.
4. Visit `/admin` and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
5. Test complaint submission, tracking, admin status/reply updates, and optional
   OpenAI, Cloudinary, and SMTP integrations.

## Environment Variables Explained

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGODB_URI` | MongoDB connection string | ✅ Yes |
| `JWT_SECRET` | Secret for JWT tokens | ✅ Yes |
| `ADMIN_NAME` | Name for the administrator created by `npm run seed` | For seed |
| `ADMIN_EMAIL` | Admin login email; required for production seeding | For seed |
| `ADMIN_PASSWORD` | Admin password; at least 12 characters for production seeding | For seed |
| `OPENAI_API_KEY` | OpenAI API key for AI features | ❌ No (local fallback available) |
| `OPENAI_MODEL` | OpenAI chat/completions model used for NLP and chatbot | ❌ No (`gpt-4o-mini` default) |
| `OPENAI_BASE_URL` | Optional OpenAI-compatible API endpoint | ❌ No |
| `CLOUDINARY_*` | Cloudinary credentials for photo uploads | ❌ No (photo upload unavailable) |
| `SMTP_*` | Email server credentials | ❌ No (fallback available) |

## Troubleshooting

### Build Errors
- Check that all dependencies are in `package.json`
- Ensure TypeScript compilation passes locally
- Check for any import errors

### Admin login or runtime errors
- Confirm an admin was seeded into the same Atlas database used by Vercel.
- Confirm `ADMIN_EMAIL` and `ADMIN_PASSWORD` match the account created by `npm run seed`.
- Confirm `JWT_SECRET` is set in the active Vercel environment and redeploy after changing it.
- Verify environment variables are set correctly
- Check MongoDB connection string
- Ensure API keys are valid

### Feature Not Working
- **Voice/Image features**: Check OpenAI API key
- **File uploads**: Check Cloudinary credentials
- **Email notifications**: Check SMTP settings

## Security Notes

1. **Use unique admin credentials** and rotate them if shared or compromised
2. **Use strong JWT_SECRET** in production
3. **Restrict MongoDB network access** as narrowly as supported by your Atlas plan and deployment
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
