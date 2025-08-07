// Safari Extension Popup Script
let selectedFormat = 'pdf';
let currentSite = null;
let conversationData = null;

document.addEventListener('DOMContentLoaded', function() {
    initializePopup();
    setupEventListeners();
    checkCurrentPage();
});

function initializePopup() {
    // Set up format selection
    document.querySelectorAll('.format-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.format-option').forEach(o => o.classList.remove('selected'));
            this.classList.add('selected');
            selectedFormat = this.dataset.format;
        });
    });
}

function setupEventListeners() {
    const exportBtn = document.getElementById('exportBtn');
    const openWebAppBtn = document.getElementById('openWebApp');
    
    exportBtn.addEventListener('click', handleExport);
    openWebAppBtn.addEventListener('click', openWebApp);
}

function checkCurrentPage() {
    // Get the current tab information
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        const currentTab = tabs[0];
        const url = currentTab.url;
        
        if (url.includes('chat.openai.com')) {
            currentSite = 'chatgpt';
            updateStatus('✅ ChatGPT detected', 'detected');
            checkForConversation();
        } else if (url.includes('claude.ai')) {
            currentSite = 'claude';
            updateStatus('✅ Claude detected', 'detected');
            checkForConversation();
        } else {
            currentSite = null;
            updateStatus('❌ Please navigate to ChatGPT or Claude', 'error');
            document.getElementById('exportBtn').disabled = true;
        }
    });
}

function checkForConversation() {
    // Inject content script to check for conversation
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        chrome.tabs.sendMessage(tabs[0].id, {
            action: 'checkConversation',
            site: currentSite
        }, function(response) {
            if (chrome.runtime.lastError) {
                updateStatus('❌ Unable to access page content', 'error');
                document.getElementById('exportBtn').disabled = true;
                return;
            }
            
            if (response && response.hasConversation) {
                conversationData = response.data;
                updateStatus(`✅ Conversation found (${response.messageCount} messages)`, 'detected');
                document.getElementById('exportBtn').disabled = false;
            } else {
                updateStatus('⚠️ No conversation found on this page', 'error');
                document.getElementById('exportBtn').disabled = true;
            }
        });
    });
}

function updateStatus(message, type) {
    const statusDiv = document.getElementById('status');
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
}

function showLoading(show) {
    const loading = document.getElementById('loading');
    const exportBtn = document.getElementById('exportBtn');
    
    if (show) {
        loading.classList.add('show');
        exportBtn.style.display = 'none';
    } else {
        loading.classList.remove('show');
        exportBtn.style.display = 'block';
    }
}

function handleExport() {
    if (!conversationData) {
        updateStatus('❌ No conversation data available', 'error');
        return;
    }
    
    showLoading(true);
    
    // Extract conversation title
    let title = conversationData.title || `${currentSite === 'chatgpt' ? 'ChatGPT' : 'Claude'} Conversation`;
    
    // Create export data
    const exportData = {
        title: title,
        source: currentSite,
        format: selectedFormat,
        htmlContent: conversationData.html,
        timestamp: new Date().toISOString()
    };
    
    // Open web app with export data
    const webAppUrl = 'http://localhost:3000';
    const dataParam = encodeURIComponent(JSON.stringify(exportData));
    const fullUrl = `${webAppUrl}?export=${dataParam}`;
    
    chrome.tabs.create({ url: fullUrl }, function(tab) {
        showLoading(false);
        updateStatus('✅ Opening web app...', 'detected');
        
        // Close popup after a short delay
        setTimeout(() => {
            window.close();
        }, 1000);
    });
}

function openWebApp() {
    const webAppUrl = 'http://localhost:3000';
    chrome.tabs.create({ url: webAppUrl });
    window.close();
}

// Handle messages from content script
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === 'conversationUpdated') {
        checkForConversation();
    }
});