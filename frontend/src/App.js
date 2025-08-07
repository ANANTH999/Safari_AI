import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FileText, 
  Download, 
  Upload, 
  MessageSquare, 
  Trash2, 
  FileDown,
  CheckCircle,
  AlertCircle,
  Loader
} from 'lucide-react';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function App() {
  const [exportHistory, setExportHistory] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('import');
  const [chatData, setChatData] = useState({
    title: '',
    source: 'chatgpt',
    format: 'pdf',
    htmlContent: ''
  });
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    fetchExportHistory();
    
    // Check for export data from Safari extension
    const urlParams = new URLSearchParams(window.location.search);
    const exportParam = urlParams.get('export');
    
    if (exportParam) {
      try {
        const exportData = JSON.parse(decodeURIComponent(exportParam));
        setChatData({
          title: exportData.title || '',
          source: exportData.source || 'chatgpt',
          format: exportData.format || 'pdf',
          htmlContent: exportData.htmlContent || ''
        });
        
        // Auto-process the export if we have valid data
        if (exportData.title && exportData.htmlContent) {
          setTimeout(() => {
            processExtensionExport(exportData);
          }, 1000);
        }
        
        showNotification('📱 Data received from Safari extension!', 'success');
        
        // Clean up URL
        window.history.replaceState(null, null, window.location.pathname);
      } catch (error) {
        console.error('Error parsing export data from URL:', error);
        showNotification('Error processing data from Safari extension', 'error');
      }
    }
  }, []);

  const processExtensionExport = async (exportData) => {
    setIsProcessing(true);
    
    try {
      // First parse the HTML to extract messages
      const parseResponse = await axios.post(`${API_BASE_URL}/api/parse-html`, {
        html_content: exportData.htmlContent,
        source: exportData.source
      });

      if (parseResponse.data.length === 0) {
        showNotification('No messages found in the provided content', 'error');
        setIsProcessing(false);
        return;
      }

      // Then export the parsed messages
      const exportResponse = await axios.post(`${API_BASE_URL}/api/export-chat`, {
        messages: parseResponse.data,
        title: exportData.title,
        source: exportData.source,
        format: exportData.format
      });

      if (exportResponse.data.status === 'completed') {
        // Trigger download
        const downloadUrl = `${API_BASE_URL}${exportResponse.data.download_url}`;
        window.open(downloadUrl, '_blank');
        
        showNotification(`🎉 Successfully exported as ${exportData.format.toUpperCase()}!`, 'success');
        fetchExportHistory(); // Refresh history
        
        // Switch to history tab to show the new export
        setActiveTab('history');
      }

    } catch (error) {
      console.error('Export error:', error);
      showNotification(
        error.response?.data?.detail || 'Error exporting chat from Safari extension', 
        'error'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const fetchExportHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/exports`);
      setExportHistory(response.data);
    } catch (error) {
      showNotification('Error fetching export history', 'error');
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleExport = async () => {
    if (!chatData.title || !chatData.htmlContent) {
      showNotification('Please provide both title and chat content', 'error');
      return;
    }

    setIsProcessing(true);
    
    try {
      // First parse the HTML to extract messages
      const parseResponse = await axios.post(`${API_BASE_URL}/api/parse-html`, {
        html_content: chatData.htmlContent,
        source: chatData.source
      });

      if (parseResponse.data.length === 0) {
        showNotification('No messages found in the provided content', 'error');
        setIsProcessing(false);
        return;
      }

      // Then export the parsed messages
      const exportResponse = await axios.post(`${API_BASE_URL}/api/export-chat`, {
        messages: parseResponse.data,
        title: chatData.title,
        source: chatData.source,
        format: chatData.format
      });

      if (exportResponse.data.status === 'completed') {
        // Trigger download
        const downloadUrl = `${API_BASE_URL}${exportResponse.data.download_url}`;
        window.open(downloadUrl, '_blank');
        
        showNotification(`Successfully exported as ${chatData.format.toUpperCase()}!`, 'success');
        fetchExportHistory(); // Refresh history
        
        // Clear form
        setChatData({
          title: '',
          source: 'chatgpt',
          format: 'pdf',
          htmlContent: ''
        });
      }

    } catch (error) {
      console.error('Export error:', error);
      showNotification(
        error.response?.data?.detail || 'Error exporting chat', 
        'error'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async (exportId, title, format) => {
    try {
      const downloadUrl = `${API_BASE_URL}/api/download/${exportId}`;
      window.open(downloadUrl, '_blank');
      showNotification('Download started!', 'success');
    } catch (error) {
      showNotification('Error downloading file', 'error');
    }
  };

  const handleDelete = async (exportId) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/exports/${exportId}`);
      showNotification('Export deleted successfully', 'success');
      fetchExportHistory();
    } catch (error) {
      showNotification('Error deleting export', 'error');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <MessageSquare className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Safari AI Chat Export</h1>
            </div>
            <div className="text-sm text-gray-500">
              Export ChatGPT & Claude conversations
            </div>
          </div>
        </div>
      </header>

      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center space-x-2 ${
          notification.type === 'success' ? 'bg-green-100 text-green-800' :
          notification.type === 'error' ? 'bg-red-100 text-red-800' :
          'bg-blue-100 text-blue-800'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="h-5 w-5" /> :
           notification.type === 'error' ? <AlertCircle className="h-5 w-5" /> :
           <FileText className="h-5 w-5" />}
          <span>{notification.message}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-8">
          <button
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'import' 
                ? 'bg-white text-gray-900 shadow-sm' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('import')}
          >
            <Upload className="h-4 w-4 inline mr-2" />
            Import & Export
          </button>
          <button
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'history' 
                ? 'bg-white text-gray-900 shadow-sm' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('history')}
          >
            <FileText className="h-4 w-4 inline mr-2" />
            Export History
          </button>
        </div>

        {/* Import Tab */}
        {activeTab === 'import' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Export Chat Conversation</h2>
            
            <div className="space-y-6">
              {/* Title Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Conversation Title
                </label>
                <input
                  type="text"
                  value={chatData.title}
                  onChange={(e) => setChatData({...chatData, title: e.target.value})}
                  placeholder="e.g., Python Tutorial Discussion"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Source Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chat Source
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="chatgpt"
                      checked={chatData.source === 'chatgpt'}
                      onChange={(e) => setChatData({...chatData, source: e.target.value})}
                      className="mr-2"
                    />
                    ChatGPT
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="claude"
                      checked={chatData.source === 'claude'}
                      onChange={(e) => setChatData({...chatData, source: e.target.value})}
                      className="mr-2"
                    />
                    Claude
                  </label>
                </div>
              </div>

              {/* Format Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Export Format
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="pdf"
                      checked={chatData.format === 'pdf'}
                      onChange={(e) => setChatData({...chatData, format: e.target.value})}
                      className="mr-2"
                    />
                    PDF
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="markdown"
                      checked={chatData.format === 'markdown'}
                      onChange={(e) => setChatData({...chatData, format: e.target.value})}
                      className="mr-2"
                    />
                    Markdown
                  </label>
                </div>
              </div>

              {/* HTML Content Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chat HTML Content
                </label>
                <div className="text-sm text-gray-600 mb-3">
                  Paste the HTML content captured by the Safari extension, or manually copy the conversation HTML.
                </div>
                <textarea
                  value={chatData.htmlContent}
                  onChange={(e) => setChatData({...chatData, htmlContent: e.target.value})}
                  placeholder="Paste HTML content here..."
                  rows={12}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                />
              </div>

              {/* Export Button */}
              <div>
                <button
                  onClick={handleExport}
                  disabled={isProcessing || !chatData.title || !chatData.htmlContent}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader className="h-5 w-5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="h-5 w-5" />
                      <span>Export Chat</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Export History</h2>
              <p className="text-gray-600 mt-1">View and manage your exported conversations</p>
            </div>
            
            <div className="divide-y">
              {exportHistory.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No exports yet. Start by importing a chat conversation above.</p>
                </div>
              ) : (
                exportHistory.map((export_item) => (
                  <div key={export_item.id} className="p-6 flex items-center justify-between hover:bg-gray-50">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{export_item.title}</h3>
                      <div className="mt-1 text-sm text-gray-500">
                        <span className="capitalize">{export_item.format}</span> • 
                        <span className="ml-1">{formatDate(export_item.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleDownload(export_item.id, export_item.title, export_item.format)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(export_item.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;