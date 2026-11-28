# Start here (Windows)

## A. Put the project in the workspace
1. Confirm this folder exists: `D:\Webistes\SmartCare-AI`.
2. Open Antigravity and choose **Open Folder** → `D:\Webistes\SmartCare-AI`.
3. Open `ANTIGRAVITY_PROMPT.md`, copy the full prompt, and paste it into the Antigravity agent panel.
4. Let the agent inspect the files first, then implement the backend, ML and frontend. Ask it to run tests/build and fix errors.

## B. Create the public GitHub repository
1. Go to https://github.com/new and sign in.
2. Repository name: `smartcare-ai-wearable`.
3. Choose **Public**.
4. Do not tick the boxes to add a README, .gitignore or licence (this project already has files for those).
5. Create the repository.

## C. Push the local project (after Git is installed)
Open PowerShell in `D:\Webistes\SmartCare-AI` and run:

```powershell
git init
git branch -M main
git add .
git status
git commit -m "Initial SmartCare AI prototype"
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/smartcare-ai-wearable.git
git push -u origin main
```

Replace `YOUR-GITHUB-USERNAME` with your GitHub username. Before `git commit`, inspect `git status` and make sure no real patient data, `.env` secrets, or private serial captures are included. Only the supplied synthetic mock data belongs in the public repo.

If `git` is not recognised, install Git for Windows first, then reopen PowerShell.

**Public repository is not the same as a live deployed website.** This creates a public source-code repository. Hosting the dashboard online is a separate later step; the ESP32's USB serial connection is local to the computer connected to it.
