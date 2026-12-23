#!/bin/bash
set -e

echo "🚀 DEPLOYING SKYCOIN4444 TO PRODUCTION"

# 1. Create checkpoint
echo "📸 Creating checkpoint..."
git add -A
git commit -m "Auto-deploy: $(date)" || true

# 2. Push to main
echo "📤 Pushing to main..."
git push origin main || true

# 3. Trigger cloud deployment
echo "☁️ Triggering cloud deployment..."
curl -X POST https://api.manus.im/deploy \
  -H "Authorization: Bearer $DEPLOY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"project":"skycoin4444-ecosystem","ref":"main"}' || true

echo "✅ Deployment triggered"
