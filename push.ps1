#!/usr/bin/env pwsh
cd "c:\Projects\nqit\nqit"
$ErrorActionPreference = "Continue"

Write-Host "=== Git Status ===" 
git status

Write-Host "`n=== Checking HEAD ===" 
cat .git\HEAD

Write-Host "`n=== Renaming branch to main ===" 
git symbolic-ref HEAD refs/heads/main
Write-Host "Renamed: $(cat .git\HEAD)"

Write-Host "`n=== Checking files staged ===" 
git diff --cached --name-only | Measure-Object -Line

Write-Host "`n=== Pushing to main ===" 
git push --force -u origin main --verbose 2>&1 | tail -30

Write-Host "`n=== Final Status ===" 
git status
