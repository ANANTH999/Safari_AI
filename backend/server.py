from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
import os
import json
import re
import uuid
from datetime import datetime
import markdown
import weasyprint
from bs4 import BeautifulSoup
import tempfile
import shutil

app = FastAPI(title="Chat Export API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class ChatMessage(BaseModel):
    role: str  # 'user', 'assistant', 'system'
    content: str
    timestamp: Optional[str] = None
    
class ChatExportRequest(BaseModel):
    messages: List[ChatMessage]
    title: str
    source: str  # 'chatgpt' or 'claude'
    format: str  # 'pdf' or 'markdown'
    
class ExportResponse(BaseModel):
    export_id: str
    status: str
    download_url: Optional[str] = None
    file_path: Optional[str] = None

# Storage
exports_storage = {}
EXPORTS_DIR = "/tmp/exports"
os.makedirs(EXPORTS_DIR, exist_ok=True)

class ChatProcessor:
    def __init__(self):
        self.chatgpt_patterns = {
            'code_block': re.compile(r'```(\w+)?\n(.*?)\n```', re.DOTALL),
            'inline_code': re.compile(r'`([^`]+)`'),
            'bold': re.compile(r'\*\*(.*?)\*\*'),
            'italic': re.compile(r'\*(.*?)\*'),
            'link': re.compile(r'\[([^\]]+)\]\(([^)]+)\)'),
        }
        
    def parse_html_content(self, html_content: str, source: str) -> List[ChatMessage]:
        """Parse HTML content from ChatGPT or Claude"""
        soup = BeautifulSoup(html_content, 'html.parser')
        messages = []
        
        if source == 'chatgpt':
            messages = self._parse_chatgpt_html(soup)
        elif source == 'claude':
            messages = self._parse_claude_html(soup)
            
        return messages
    
    def _parse_chatgpt_html(self, soup: BeautifulSoup) -> List[ChatMessage]:
        messages = []
        
        # Look for conversation turns in ChatGPT
        conversation_turns = soup.find_all('div', {'data-message-author-role': True})
        
        for turn in conversation_turns:
            role = turn.get('data-message-author-role', 'unknown')
            content_div = turn.find('div', class_='markdown')
            
            if content_div:
                content = self._extract_formatted_content(content_div)
                messages.append(ChatMessage(
                    role=role,
                    content=content,
                    timestamp=datetime.now().isoformat()
                ))
                
        return messages
    
    def _parse_claude_html(self, soup: BeautifulSoup) -> List[ChatMessage]:
        messages = []
        
        # Look for conversation turns in Claude
        message_divs = soup.find_all('div', class_=['Human', 'Assistant']) or \
                      soup.find_all('div', {'data-testid': re.compile(r'message-')})
        
        for div in message_divs:
            role = 'user' if 'Human' in div.get('class', []) else 'assistant'
            content = self._extract_formatted_content(div)
            
            messages.append(ChatMessage(
                role=role,
                content=content,
                timestamp=datetime.now().isoformat()
            ))
            
        return messages
    
    def _extract_formatted_content(self, element) -> str:
        """Extract content while preserving formatting"""
        # Handle code blocks
        code_blocks = element.find_all('pre')
        for block in code_blocks:
            code_content = block.get_text()
            language = ''
            
            # Try to detect language from class names
            if block.find('code'):
                code_elem = block.find('code')
                classes = code_elem.get('class', [])
                for cls in classes:
                    if cls.startswith('language-'):
                        language = cls.replace('language-', '')
                        break
                        
            # Replace with markdown code block
            block.replace_with(f"```{language}\n{code_content}\n```")
        
        # Handle inline code
        inline_codes = element.find_all('code')
        for code in inline_codes:
            if not code.parent.name == 'pre':  # Skip if already in pre block
                code.replace_with(f"`{code.get_text()}`")
        
        # Handle tables
        tables = element.find_all('table')
        for table in tables:
            markdown_table = self._convert_table_to_markdown(table)
            table.replace_with(markdown_table)
        
        # Handle bold and italic
        for strong in element.find_all(['strong', 'b']):
            strong.replace_with(f"**{strong.get_text()}**")
            
        for em in element.find_all(['em', 'i']):
            em.replace_with(f"*{em.get_text()}*")
        
        # Handle links
        for link in element.find_all('a'):
            href = link.get('href', '')
            text = link.get_text()
            if href:
                link.replace_with(f"[{text}]({href})")
            else:
                link.replace_with(text)
        
        # Handle lists
        for ul in element.find_all('ul'):
            items = []
            for li in ul.find_all('li'):
                items.append(f"- {li.get_text()}")
            ul.replace_with('\n'.join(items) + '\n')
            
        for ol in element.find_all('ol'):
            items = []
            for i, li in enumerate(ol.find_all('li'), 1):
                items.append(f"{i}. {li.get_text()}")
            ol.replace_with('\n'.join(items) + '\n')
        
        return element.get_text()
    
    def _convert_table_to_markdown(self, table) -> str:
        """Convert HTML table to Markdown format"""
        rows = table.find_all('tr')
        if not rows:
            return ""
        
        markdown_rows = []
        
        # Process header row
        header_row = rows[0]
        headers = [th.get_text().strip() for th in header_row.find_all(['th', 'td'])]
        markdown_rows.append('| ' + ' | '.join(headers) + ' |')
        markdown_rows.append('| ' + ' | '.join(['---'] * len(headers)) + ' |')
        
        # Process data rows
        for row in rows[1:]:
            cells = [td.get_text().strip() for td in row.find_all(['td', 'th'])]
            markdown_rows.append('| ' + ' | '.join(cells) + ' |')
        
        return '\n'.join(markdown_rows) + '\n'

    def convert_to_markdown(self, messages: List[ChatMessage], title: str) -> str:
        """Convert chat messages to formatted markdown"""
        markdown_content = f"# {title}\n\n"
        markdown_content += f"*Exported on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}*\n\n---\n\n"
        
        for message in messages:
            role_display = "🧑‍💻 **You**" if message.role == 'user' else "🤖 **Assistant**"
            markdown_content += f"## {role_display}\n\n"
            markdown_content += f"{message.content}\n\n---\n\n"
        
        return markdown_content
    
    def convert_to_pdf(self, messages: List[ChatMessage], title: str) -> str:
        """Convert chat messages to PDF"""
        try:
            # First convert to markdown, then to HTML, then to PDF
            markdown_content = self.convert_to_markdown(messages, title)
            
            # Convert markdown to HTML
            html_content = markdown.markdown(markdown_content, extensions=['codehilite', 'tables', 'fenced_code'])
            
            # Create styled HTML
            styled_html = f"""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>{title}</title>
                <style>
                    body {{
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 800px;
                        margin: 0 auto;
                        padding: 20px;
                    }}
                    h1, h2, h3 {{ color: #2c3e50; }}
                    code {{
                        background-color: #f8f9fa;
                        padding: 2px 4px;
                        border-radius: 3px;
                        font-family: 'Monaco', 'Consolas', monospace;
                    }}
                    pre {{
                        background-color: #f8f9fa;
                        border: 1px solid #e9ecef;
                        border-radius: 5px;
                        padding: 15px;
                        overflow-x: auto;
                    }}
                    table {{
                        border-collapse: collapse;
                        width: 100%;
                        margin: 15px 0;
                    }}
                    th, td {{
                        border: 1px solid #ddd;
                        padding: 8px;
                        text-align: left;
                    }}
                    th {{
                        background-color: #f8f9fa;
                        font-weight: bold;
                    }}
                    blockquote {{
                        border-left: 4px solid #3498db;
                        padding-left: 15px;
                        margin-left: 0;
                        color: #555;
                    }}
                    hr {{
                        border: none;
                        border-top: 2px solid #ecf0f1;
                        margin: 30px 0;
                    }}
                </style>
            </head>
            <body>
                {html_content}
            </body>
            </html>
            """
            
            # Generate PDF
            export_id = str(uuid.uuid4())
            pdf_path = os.path.join(EXPORTS_DIR, f"{export_id}.pdf")
            
            # Write PDF - just pass the filename
            html_doc = weasyprint.HTML(string=styled_html)
            html_doc.write_pdf(pdf_path)
            
            return pdf_path
            
        except Exception as e:
            print(f"PDF conversion error: {e}")
            import traceback
            traceback.print_exc()
            raise e

# Initialize processor
processor = ChatProcessor()

@app.get("/")
async def root():
    return {"message": "Chat Export API is running"}

@app.post("/api/parse-html", response_model=List[ChatMessage])
async def parse_html(request: dict):
    """Parse HTML content from ChatGPT or Claude"""
    try:
        html_content = request.get('html_content', '')
        source = request.get('source', 'chatgpt')
        
        messages = processor.parse_html_content(html_content, source)
        return messages
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error parsing HTML: {str(e)}")

@app.post("/api/export-chat", response_model=ExportResponse)
async def export_chat(request: ChatExportRequest):
    """Export chat conversation to PDF or Markdown"""
    try:
        export_id = str(uuid.uuid4())
        
        if request.format == 'markdown':
            markdown_content = processor.convert_to_markdown(request.messages, request.title)
            
            # Save markdown file
            file_path = os.path.join(EXPORTS_DIR, f"{export_id}.md")
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(markdown_content)
                
        elif request.format == 'pdf':
            file_path = processor.convert_to_pdf(request.messages, request.title)
            
        else:
            raise HTTPException(status_code=400, detail="Format must be 'pdf' or 'markdown'")
        
        # Store export info
        exports_storage[export_id] = {
            'id': export_id,
            'title': request.title,
            'format': request.format,
            'file_path': file_path,
            'created_at': datetime.now().isoformat(),
            'status': 'completed'
        }
        
        return ExportResponse(
            export_id=export_id,
            status='completed',
            download_url=f"/api/download/{export_id}",
            file_path=file_path
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error exporting chat: {str(e)}")

@app.get("/api/download/{export_id}")
async def download_file(export_id: str):
    """Download exported file"""
    if export_id not in exports_storage:
        raise HTTPException(status_code=404, detail="Export not found")
    
    export_info = exports_storage[export_id]
    file_path = export_info['file_path']
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    filename = f"{export_info['title']}.{export_info['format']}"
    
    return FileResponse(
        path=file_path,
        filename=filename,
        media_type='application/octet-stream'
    )

@app.get("/api/exports")
async def list_exports():
    """List all exports"""
    return list(exports_storage.values())

@app.delete("/api/exports/{export_id}")
async def delete_export(export_id: str):
    """Delete an export"""
    if export_id not in exports_storage:
        raise HTTPException(status_code=404, detail="Export not found")
    
    export_info = exports_storage[export_id]
    file_path = export_info['file_path']
    
    # Delete file
    if os.path.exists(file_path):
        os.remove(file_path)
    
    # Remove from storage
    del exports_storage[export_id]
    
    return {"message": "Export deleted successfully"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)