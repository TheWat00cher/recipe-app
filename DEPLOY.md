# 🚀 Recipe App - Google Cloud Deployment Guide

This guide walks you through deploying the Recipe App to Google Cloud using:
- **Cloud Run** for the backend API
- **Firebase Hosting** for the frontend

## Prerequisites

1. **Google Cloud Account** with billing enabled
2. **Google Cloud CLI** installed ([Install Guide](https://cloud.google.com/sdk/docs/install))
3. **Firebase CLI** installed (`npm install -g firebase-tools`)
4. **A Gemini API Key** (since Ollama won't work on Cloud Run)

## Step-by-Step Deployment

### Step 1: Get a Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Save it for later use

### Step 2: Create Google Cloud Project

```powershell
# Login to Google Cloud
gcloud auth login

# Create a new project (or use existing)
gcloud projects create your-recipe-app-project --name="Recipe App"

# Set as default project
gcloud config set project your-recipe-app-project

# Enable billing (required for Cloud Run)
# Do this in Google Cloud Console: https://console.cloud.google.com/billing
```

### Step 3: Enable Required APIs

```powershell
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable artifactregistry.googleapis.com
```

### Step 4: Deploy Backend to Cloud Run

```powershell
cd recipe-app/backend

# Deploy with Gemini API key
gcloud run deploy recipe-api `
  --source . `
  --region us-central1 `
  --allow-unauthenticated `
  --set-env-vars="GEMINI_API_KEY=your_gemini_api_key_here"

# Note the URL that's printed (e.g., https://recipe-api-xxxxx-uc.a.run.app)
```

### Step 5: Update Frontend API URL

Edit `frontend/.env.production`:
```
VITE_API_URL=https://recipe-api-xxxxx-uc.a.run.app
```

Replace with your actual Cloud Run URL from Step 4.

### Step 6: Build and Deploy Frontend

```powershell
cd recipe-app/frontend

# Build the production bundle
npm run build

# Login to Firebase
firebase login

# Initialize Firebase (if first time)
firebase init hosting
# - Select your project
# - Set public directory to: dist
# - Configure as single-page app: Yes
# - Don't overwrite index.html

# Deploy
firebase deploy --only hosting
```

## Quick Deployment Script

For convenience, you can use the provided PowerShell script:

```powershell
cd recipe-app

# Run the deployment script
.\deploy.ps1 -ProjectId "your-project-id" -GeminiApiKey "your-gemini-api-key"
```

## Environment Variables

### Backend (Cloud Run)
| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google Gemini API key | Yes (for production) |
| `OPENAI_API_KEY` | OpenAI API key (fallback) | No |
| `PORT` | Server port (auto-set by Cloud Run) | Auto |

### Frontend
| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL (Cloud Run URL) |

## Troubleshooting

### Backend not responding
```powershell
# Check Cloud Run logs
gcloud run services logs read recipe-api --region us-central1
```

### CORS issues
The backend is configured to allow all origins. If you need to restrict it, update `backend/server.js`.

### Build fails on Cloud Run
```powershell
# Check build logs
gcloud builds list --limit=5
gcloud builds log BUILD_ID
```

## Costs

- **Cloud Run**: Pay-per-use, free tier includes 2 million requests/month
- **Firebase Hosting**: Free tier includes 10GB storage, 360MB/day transfer
- **Gemini API**: Free tier available

## Updating the App

### Backend update:
```powershell
cd backend
gcloud run deploy recipe-api --source . --region us-central1
```

### Frontend update:
```powershell
cd frontend
npm run build
firebase deploy --only hosting
```

## Custom Domain (Optional)

### Firebase Hosting:
```powershell
firebase hosting:sites:create your-custom-domain
# Then configure DNS as instructed
```

### Cloud Run:
Use Cloud Run domain mapping in Google Cloud Console.

---

🎉 Your Recipe App is now live on Google Cloud!
