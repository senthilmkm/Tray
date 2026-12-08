$ErrorActionPreference = "Stop"
$Project = "tray-jewelry-app"
$Region = "us-central1"
$Account = "tray-vertex"
$Billing = $env:TRAY_BILLING_ACCOUNT
if (-not $Billing) { $Billing = "01FA05-4CC8CA-520BD8" }

gcloud billing projects link $Project --billing-account=$Billing
if ($LASTEXITCODE -ne 0) { throw "Billing could not be attached. Vertex stays off until Google raises the billing project quota." }

gcloud services enable aiplatform.googleapis.com cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com run.googleapis.com firestore.googleapis.com --project=$Project
gcloud iam service-accounts create $Account --display-name="Tray Vertex" --project=$Project
gcloud projects add-iam-policy-binding $Project --member="serviceAccount:${Account}@${Project}.iam.gserviceaccount.com" --role="roles/aiplatform.user"
gcloud projects add-iam-policy-binding $Project --member="serviceAccount:${Account}@${Project}.iam.gserviceaccount.com" --role="roles/datastore.user"
gcloud firestore databases create --location=$Region --project=$Project --quiet
gcloud functions deploy tray --gen2 --runtime=nodejs22 --region=$Region --source="c:\Workspaces\Tray\function" --entry-point=tray --trigger-http --allow-unauthenticated --memory=512Mi --timeout=60s --service-account="${Account}@${Project}.iam.gserviceaccount.com" --update-env-vars="GOOGLE_CLOUD_PROJECT=${Project},VERTEX_LOCATION=global,TRAY_MODEL=gemini-3.1-flash-lite,TRAY_MODEL_ARMED=true,APPLE_TEAM_ID=2KJK6895B3,APPLE_KEY_ID=2UDRM4Y45M,APPLE_BUNDLE_ID=app.tray.jewelry" --update-secrets="REVENUECAT_SECRET=tray-revenuecat:latest,APPLE_DEVICECHECK_KEY=tray-devicecheck:latest" --project=$Project
gcloud functions describe tray --gen2 --region=$Region --project=$Project --format="value(serviceConfig.uri)"
