# 🚀 Safari AI Chat Export - Quick Setup Guide

## 📥 Getting the Code

**Option 1: Manual File Copy**
1. Copy all the files from the structure shown below to your local machine
2. Maintain the exact folder structure

**Option 2: Create Your Own GitHub Repo**
1. Create a new repository on GitHub
2. Copy all these files to your repo
3. Push to GitHub
4. Clone on any machine you want to use it

## 📁 Project Structure to Create:
```
safari-chat-export/
├── backend/
│   ├── server.py
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── manifest.json
│   ├── src/
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   ├── .env
│   ├── tailwind.config.js
│   └── postcss.config.js
├── safari-extension/
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   ├── content-script.js
│   └── README.md
├── README.md
├── DEPLOYMENT_GUIDE.md
└── SETUP_INSTRUCTIONS.md
```

## ⚡ Quick Setup Commands:

### 1. Backend Setup:
```bash
cd backend
pip install -r requirements.txt
python server.py
```
**Backend runs on:** http://localhost:8001

### 2. Frontend Setup:
```bash
cd frontend
npm install
npm start
```
**Frontend runs on:** http://localhost:3000

### 3. Safari Extension:
1. Open Safari → Preferences → Advanced → Enable "Show Develop menu"
2. Safari → Develop → Allow Unsigned Extensions
3. Safari → Preferences → Extensions → Click "+" → Select `safari-extension` folder
4. Enable the extension

## 🎯 Usage:
1. **Web App**: Visit http://localhost:3000
2. **Safari Extension**: Click icon on ChatGPT/Claude pages
3. **Export**: Choose PDF or Markdown format
4. **Download**: Get beautifully formatted files

## 🛠 Troubleshooting:
- **Backend not starting?** Check if Python and pip are installed
- **Frontend not loading?** Make sure Node.js and npm are installed
- **Extension not working?** Ensure "Allow Unsigned Extensions" is enabled

## 🎉 You're Ready!
The app preserves code blocks, tables, formatting, and creates professional PDFs and clean Markdown files.