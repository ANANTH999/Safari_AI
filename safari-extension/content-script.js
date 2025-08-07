// Safari Extension Content Script for ChatGPT and Claude
(function() {
    'use strict';
    
    let lastConversationHash = '';
    let isMonitoring = false;
    
    // Initialize the content script
    function initialize() {
        console.log('Safari AI Chat Export: Content script loaded on', window.location.hostname);
        startMonitoring();
    }
    
    // Start monitoring for conversation changes
    function startMonitoring() {
        if (isMonitoring) return;
        isMonitoring = true;
        
        // Check for changes every 2 seconds
        setInterval(checkForConversationUpdates, 2000);
        
        // Also listen for DOM changes
        if (window.MutationObserver) {
            const observer = new MutationObserver(function(mutations) {
                let hasChanges = false;
                mutations.forEach(function(mutation) {
                    if (mutation.addedNodes.length > 0) {
                        hasChanges = true;
                    }
                });
                
                if (hasChanges) {
                    setTimeout(checkForConversationUpdates, 500);
                }
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    }
    
    // Check if conversation has been updated
    function checkForConversationUpdates() {
        const conversationData = extractConversationData();
        const currentHash = conversationData ? generateHash(conversationData.html) : '';
        
        if (currentHash !== lastConversationHash) {
            lastConversationHash = currentHash;
            
            // Notify popup if it's open
            if (chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({
                    action: 'conversationUpdated',
                    data: conversationData
                }).catch(() => {
                    // Popup might not be open, ignore error
                });
            }
        }
    }
    
    // Extract conversation data based on current site
    function extractConversationData() {
        const hostname = window.location.hostname;
        
        if (hostname.includes('chat.openai.com')) {
            return extractChatGPTData();
        } else if (hostname.includes('claude.ai')) {
            return extractClaudeData();
        }
        
        return null;
    }
    
    // Extract ChatGPT conversation data
    function extractChatGPTData() {
        try {
            // Find the main conversation container
            let conversationContainer = document.querySelector('main[class*="conversation"]') ||
                                     document.querySelector('[role="main"]') ||
                                     document.querySelector('main');
            
            if (!conversationContainer) {
                // Fallback: look for message containers
                const messageContainers = document.querySelectorAll('[data-message-author-role]');
                if (messageContainers.length === 0) {
                    return null;
                }
                
                // Create a wrapper for all messages
                conversationContainer = document.createElement('div');
                messageContainers.forEach(msg => {
                    conversationContainer.appendChild(msg.cloneNode(true));
                });
            }
            
            // Get conversation title
            let title = '';
            const titleElement = document.querySelector('title');
            if (titleElement) {
                title = titleElement.textContent.replace(' | ChatGPT', '').trim();
            }
            
            // Fallback title generation
            if (!title || title === 'ChatGPT') {
                const firstMessage = document.querySelector('[data-message-author-role="user"] .markdown');
                if (firstMessage) {
                    title = firstMessage.textContent.substring(0, 50).trim() + '...';
                } else {
                    title = 'ChatGPT Conversation ' + new Date().toLocaleDateString();
                }
            }
            
            return {
                html: conversationContainer.outerHTML,
                title: title,
                messageCount: document.querySelectorAll('[data-message-author-role]').length,
                site: 'chatgpt'
            };
            
        } catch (error) {
            console.error('Error extracting ChatGPT data:', error);
            return null;
        }
    }
    
    // Extract Claude conversation data
    function extractClaudeData() {
        try {
            // Find conversation container - Claude has different structures
            let conversationContainer = document.querySelector('[data-testid="conversation"]') ||
                                     document.querySelector('.conversation') ||
                                     document.querySelector('main');
            
            if (!conversationContainer) {
                // Look for message containers
                const messageElements = document.querySelectorAll('[class*="message"]') ||
                                       document.querySelectorAll('[data-testid*="message"]');
                
                if (messageElements.length === 0) {
                    return null;
                }
                
                conversationContainer = document.createElement('div');
                messageElements.forEach(msg => {
                    conversationContainer.appendChild(msg.cloneNode(true));
                });
            }
            
            // Get conversation title
            let title = '';
            const titleElement = document.querySelector('h1') || 
                                document.querySelector('[data-testid="conversation-title"]') ||
                                document.querySelector('title');
            
            if (titleElement) {
                title = titleElement.textContent.replace(' — Claude', '').trim();
            }
            
            // Fallback title generation
            if (!title || title === 'Claude') {
                const firstUserMessage = document.querySelector('[class*="user"] p, [class*="Human"] p');
                if (firstUserMessage) {
                    title = firstUserMessage.textContent.substring(0, 50).trim() + '...';
                } else {
                    title = 'Claude Conversation ' + new Date().toLocaleDateString();
                }
            }
            
            return {
                html: conversationContainer.outerHTML,
                title: title,
                messageCount: document.querySelectorAll('[class*="message"], [data-testid*="message"]').length,
                site: 'claude'
            };
            
        } catch (error) {
            console.error('Error extracting Claude data:', error);
            return null;
        }
    }
    
    // Generate a simple hash for comparison
    function generateHash(str) {
        if (!str) return '';
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return hash.toString();
    }
    
    // Listen for messages from popup
    if (chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
            if (request.action === 'checkConversation') {
                const conversationData = extractConversationData();
                
                sendResponse({
                    hasConversation: conversationData !== null,
                    data: conversationData,
                    messageCount: conversationData ? conversationData.messageCount : 0,
                    site: request.site
                });
            }
            
            return true; // Keep the message channel open for async response
        });
    }
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }
    
})();