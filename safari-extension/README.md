# Safari AI Chat Export Extension

This Safari extension allows you to export ChatGPT and Claude conversations with one click.

## Installation (Development Mode)

1. **Enable Developer Features**:
   - Open Safari
   - Go to Safari > Preferences > Advanced
   - Check "Show Develop menu in menu bar"

2. **Allow Unsigned Extensions**:
   - In Safari, go to Develop > Allow Unsigned Extensions
   - This enables loading of development extensions

3. **Load the Extension**:
   - Open Safari > Preferences > Extensions
   - Click "+" button in bottom left
   - Navigate to this `/safari-extension/` folder
   - Select the folder and click "Select Folder"
   - Enable the extension when prompted

## Usage

1. **Navigate to a chat**:
   - Go to ChatGPT (chat.openai.com) or Claude (claude.ai)
   - Open any conversation with messages

2. **Export the conversation**:
   - Click the Safari AI Chat Export icon in Safari's toolbar
   - Choose your preferred format (PDF or Markdown)
   - Click "Export Conversation"
   - The web app will open with your formatted export ready for download

3. **Manage exports**:
   - Visit the web app at http://localhost:3000
   - View your export history and download previous exports

## Features

- **Auto-detection**: Automatically detects when you're on ChatGPT or Claude
- **Format preservation**: Maintains code blocks, tables, formatting
- **Real-time monitoring**: Updates when conversation changes
- **Multiple formats**: Export as PDF or Markdown
- **Web app integration**: Seamless handoff to processing interface

## Supported Sites

- ✅ ChatGPT (chat.openai.com)
- ✅ Claude (claude.ai)
- 🔄 More AI platforms coming soon

## Development

The extension consists of:
- `manifest.json` - Extension configuration
- `popup.html` - Extension popup interface
- `popup.js` - Popup functionality
- `content-script.js` - Page content extraction

## Troubleshooting

**Extension not appearing?**
- Make sure you've enabled "Allow Unsigned Extensions" in Safari's Develop menu
- Try reloading Safari after installation

**No conversation detected?**
- Make sure you're on a ChatGPT or Claude conversation page
- Refresh the page and try again

**Export not working?**
- Ensure the web app is running on http://localhost:3000
- Check that the backend API is running on http://localhost:8001

## Privacy & Security

- All conversation data is processed locally
- No data is sent to external servers
- Temporary export files are cleaned up automatically
- Extension only activates on ChatGPT and Claude domains