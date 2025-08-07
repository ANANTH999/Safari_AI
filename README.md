# Safari AI Chat Export

Export your ChatGPT and Claude conversations to beautifully formatted PDF and Markdown files with full formatting preservation.

## Features

- 🤖 **Multi-Platform Support**: Works with ChatGPT and Claude
- 📄 **Multiple Formats**: Export to PDF and Markdown
- 🎨 **Format Preservation**: Maintains code blocks, tables, links, and formatting
- 🧩 **Safari Extension**: Easy one-click export from any conversation
- 📱 **Web Dashboard**: Manage and download your exported conversations
- 🔄 **Real-time Processing**: Instant export with progress feedback

## How It Works

### Option 1: Safari Extension (Recommended)
1. Install the Safari extension from `/safari-extension/`
2. Navigate to a ChatGPT or Claude conversation
3. Click the extension icon in Safari toolbar
4. Choose your export format (PDF/Markdown)
5. Click "Export Conversation" - the web app opens with your formatted file

### Option 2: Manual Web App
1. Copy the HTML content from a ChatGPT/Claude conversation
2. Visit the web app at `http://localhost:3000`
3. Paste the HTML content and configure export settings
4. Download your formatted file

## Tech Stack

- **Backend**: FastAPI (Python) with PDF generation and HTML parsing
- **Frontend**: React with Tailwind CSS for modern UI
- **Safari Extension**: Native browser integration for seamless exports
- **Processing**: BeautifulSoup for HTML parsing, WeasyPrint for PDF generation

## Installation

1. **Backend Setup**:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Frontend Setup**:
   ```bash
   cd frontend
   yarn install
   ```

3. **Safari Extension**:
   - Open Safari > Preferences > Advanced > Show Develop menu
   - Develop > Allow Unsigned Extensions (for development)
   - Load the extension from `/safari-extension/` folder

4. **Run Services**:
   ```bash
   sudo supervisorctl restart all
   ```

## Usage

### Web App Features
- **Import & Export Tab**: Process new conversations
- **Export History Tab**: View and manage previous exports
- **Format Options**: Choose between PDF and Markdown
- **Source Selection**: Specify ChatGPT or Claude for optimal parsing

### Safari Extension Features
- **Auto-Detection**: Automatically detects ChatGPT/Claude pages
- **Real-time Monitoring**: Updates when conversation changes
- **Quick Export**: One-click export with format selection
- **Web App Integration**: Seamlessly opens processed content

## Export Features

### PDF Output
- Professional styling with syntax highlighting
- Preserved table formatting and structure
- Clean typography optimized for reading
- Mathematical expressions maintained
- Proper headers and conversation threading

### Markdown Output
- GitHub-flavored markdown compatibility
- Code blocks with language detection
- Table preservation with proper formatting
- Link and emphasis formatting maintained
- Conversation structure with clear speaker identification

## API Endpoints

- `POST /api/parse-html` - Parse HTML content from ChatGPT/Claude
- `POST /api/export-chat` - Export parsed conversation to PDF/Markdown
- `GET /api/download/{export_id}` - Download generated export file
- `GET /api/exports` - List all export history
- `DELETE /api/exports/{export_id}` - Delete an export

## Development

### Backend Development
```bash
cd backend
python server.py  # Runs on http://localhost:8001
```

### Frontend Development
```bash
cd frontend
yarn start  # Runs on http://localhost:3000
```

### Safari Extension Development
1. Make changes to files in `/safari-extension/`
2. Reload extension in Safari Developer settings
3. Test on ChatGPT/Claude pages

## Browser Compatibility

- ✅ Safari (Primary target with extension)
- ✅ Chrome/Edge (Web app only)
- ✅ Firefox (Web app only)

## Supported Platforms

- ✅ **ChatGPT** (chat.openai.com)
- ✅ **Claude** (claude.ai)
- 🔄 **Gemini** (Coming soon)
- 🔄 **Bing Chat** (Coming soon)

## Export Quality

- **Code Blocks**: Syntax highlighting preserved in both PDF and Markdown
- **Tables**: Structure and alignment maintained
- **Mathematics**: LaTeX and inline math expressions supported
- **Links**: Clickable links in PDF, proper markdown format
- **Images**: Referenced and embedded where possible
- **Lists**: Ordered and unordered lists with proper nesting
- **Quotes**: Blockquotes and citations formatted correctly

## Security & Privacy

- **Local Processing**: All conversation data processed locally
- **No Data Storage**: Conversations not permanently stored
- **Temporary Files**: Export files cleaned up after download
- **Safe Parsing**: HTML content sanitized during processing

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, feature requests, or questions:
- Create an issue in the GitHub repository
- Check existing documentation and README
- Verify Safari extension permissions are properly set

---

**Note**: This tool is designed for personal use to export your own conversations. Please respect the terms of service of ChatGPT, Claude, and other AI platforms.