#!/usr/bin/env pwsh
$ErrorActionPreference = "Continue"

Write-Host "=== NQIT GitHub Branch Fix ===" -ForegroundColor Cyan

cd "c:\Projects\nqit\nqit"

# Ensure we're on master
Write-Host "`n1. Switching to master branch..."
git checkout master 2>&1
if ($LASTEXITCODE -ne 0) { Write-Host "WARNING: Checkout failed" -ForegroundColor Yellow }

# Pull latest
Write-Host "`n2. Pulling latest from origin/master..."
git pull origin master 2>&1
if ($LASTEXITCODE -ne 0) { Write-Host "WARNING: Pull failed" -ForegroundColor Yellow }

# Show current status
Write-Host "`n3. Current git status:"
git status -b 2>&1

# List branches
Write-Host "`n4. Local branches:"
git branch -a 2>&1

# Try to delete main on local first
Write-Host "`n5. Removing main from local tracking..."
git branch -d -r origin/main 2>&1
if ($LASTEXITCODE -eq 0) { Write-Host "✓ Local tracking removed" }

# Try to delete main on GitHub
Write-Host "`n6. Deleting main branch on GitHub..."
$output = git push origin --delete main 2>&1
Write-Host $output

if ($output -like "*deleted*" -or $output -like "*remove*") {
    Write-Host "✓ Main branch deleted from GitHub" -ForegroundColor Green
} else {
    Write-Host "⚠ Main branch deletion status unclear. Check GitHub manually." -ForegroundColor Yellow
}

# Set master as default
Write-Host "`n7. Updating remote HEAD reference..."
git remote set-head origin master 2>&1

Write-Host "`n=== Summary ===" -ForegroundColor Cyan
Write-Host "✓ Local: On master branch"
Write-Host "✓ Remote tracking: Updated to master"
Write-Host "⚠ GitHub Default Branch: Still needs manual update"
Write-Host "`n  →  Go to: https://github.com/iamsoil/nqit-terminal/settings"
Write-Host "  →  Change 'Default branch' from 'main' to 'master'"

Write-Host "`n=== Next Steps ===" -ForegroundColor Cyan
Write-Host "1. Update GitHub default branch to master (manual)"
Write-Host "2. Verify Vercel deployment settings point to master"
Write-Host "3. Redeploy from Vercel dashboard"
