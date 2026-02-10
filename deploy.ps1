# Google Cloud Deployment Script for Recipe App
# Run this in PowerShell with appropriate permissions

param(
    [Parameter(Mandatory=$true)]
    [string]$ProjectId,
    
    [string]$Region = "us-central1",
    
    [string]$GeminiApiKey = ""
)

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Recipe App - Google Cloud Deployment" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "[1/6] Checking prerequisites..." -ForegroundColor Yellow

$gcloudInstalled = Get-Command gcloud -ErrorAction SilentlyContinue
if (-not $gcloudInstalled) {
    Write-Host "ERROR: Google Cloud CLI not found. Please install it from:" -ForegroundColor Red
    Write-Host "https://cloud.google.com/sdk/docs/install" -ForegroundColor Cyan
    exit 1
}

$firebaseInstalled = Get-Command firebase -ErrorAction SilentlyContinue
if (-not $firebaseInstalled) {
    Write-Host "Firebase CLI not found. Installing..." -ForegroundColor Yellow
    npm install -g firebase-tools
}

# Set project
Write-Host "[2/6] Setting up Google Cloud project..." -ForegroundColor Yellow
gcloud config set project $ProjectId

# Enable required APIs
Write-Host "[3/6] Enabling required APIs..." -ForegroundColor Yellow
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable artifactregistry.googleapis.com

# Deploy Backend to Cloud Run
Write-Host "[4/6] Deploying Backend to Cloud Run..." -ForegroundColor Yellow
Push-Location backend

$deployCmd = "gcloud run deploy recipe-api --source . --region $Region --allow-unauthenticated --set-env-vars=NODE_ENV=production"

if ($GeminiApiKey) {
    $deployCmd += ",GEMINI_API_KEY=$GeminiApiKey"
}

Invoke-Expression $deployCmd

# Get the Cloud Run URL
$backendUrl = gcloud run services describe recipe-api --region $Region --format="value(status.url)"
Write-Host "Backend deployed at: $backendUrl" -ForegroundColor Green
Pop-Location

# Build and Deploy Frontend
Write-Host "[5/6] Building Frontend..." -ForegroundColor Yellow
Push-Location frontend

# Update the .env.production with the backend URL
$envContent = "VITE_API_URL=$backendUrl"
Set-Content -Path ".env.production" -Value $envContent

# Build the frontend
npm run build

# Deploy to Firebase
Write-Host "[6/6] Deploying Frontend to Firebase..." -ForegroundColor Yellow

# Update .firebaserc with project ID
$firebaserc = @{
    projects = @{
        default = $ProjectId
    }
} | ConvertTo-Json
Set-Content -Path ".firebaserc" -Value $firebaserc

firebase deploy --only hosting

Pop-Location

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   Deployment Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend API: $backendUrl" -ForegroundColor Cyan
Write-Host "Frontend: Check Firebase console for hosting URL" -ForegroundColor Cyan
Write-Host ""
Write-Host "Note: If you haven't set up Firebase yet, run:" -ForegroundColor Yellow
Write-Host "  firebase login" -ForegroundColor White
Write-Host "  firebase init hosting (select your project)" -ForegroundColor White
