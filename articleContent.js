let articleExtractButton = null;
let articleFloatingPanel = null;
let currentThemeColor = '#1DA1F2';
let isButtonVisible = false;

function getTranslation(key, callback) {
    try {
        if (!chrome.runtime?.id) {
            console.warn('[articleContent] Extension context invalid, using default text');
            if (callback) callback(getDefaultText(key));
            return;
        }

        chrome.runtime.sendMessage({
            action: "getTranslation",
            key: key
        }, function(response) {
            if (chrome.runtime.lastError) {
                console.warn('[articleContent] Runtime error:', chrome.runtime.lastError);
                if (callback) callback(getDefaultText(key));
                return;
            }
            if (response && response.translation) {
                if (callback) callback(response.translation);
            } else {
                console.warn('[articleContent] Translation not found for key:', key);
                if (callback) callback(getDefaultText(key));
            }
        });
    } catch (error) {
        console.warn('[articleContent] Error getting translation:', error);
        if (callback) callback(getDefaultText(key));
    }
}

function getDefaultText(key) {
    const defaults = {
        extractArticle: 'Extract Article',
        exportTxt: 'Export TXT',
        exportPdf: 'Export PDF',
        previewArticle: 'Preview',
        articleExtracted: 'Article extracted successfully',
        extractFailed: 'Failed to extract article'
    };
    return defaults[key] || key;
}

function isTwitterPage() {
    const url = window.location.href;
    return url.includes('twitter.com') || url.includes('x.com');
}

function isLikelyArticlePage() {
    if (isTwitterPage()) {
        return false;
    }

    const url = window.location.href;
    
    const articlePatterns = [
        /\/article\//,
        /\/post\//,
        /\/news\//,
        /\/story\//,
        /\/blog\//,
        /-\d+\.html$/,
        /\d{4}\/\d{2}\/\d{2}/,
        /\?id=\d+/,
        /\/p\//,
        /\/detail\//,
        /\/view\//,
        /\/read\//
    ];

    for (let i = 0; i < articlePatterns.length; i++) {
        if (articlePatterns[i].test(url)) {
            return true;
        }
    }

    const h1Count = document.querySelectorAll('h1').length;
    const pCount = document.querySelectorAll('p').length;
    
    if (h1Count === 1 && pCount >= 5) {
        return true;
    }

    return false;
}

function createArticleExtractButton() {
    try {
        if (!(articleExtractButton instanceof Node)) {
            articleExtractButton = document.createElement('button');
            
            getTranslation("extractArticle", function(buttonText) {
                articleExtractButton.textContent = buttonText;
                
                articleExtractButton.style.cssText = `
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 2147483647;
                    background-color: ${currentThemeColor};
                    color: white;
                    border: none;
                    border-radius: 25px;
                    padding: 12px 24px;
                    cursor: pointer;
                    font-size: 14px;
                    font-weight: 500;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                    transition: all 0.3s ease;
                    font-family: Arial, sans-serif;
                `;
                
                articleExtractButton.addEventListener('mouseenter', function() {
                    this.style.transform = 'scale(1.05)';
                    this.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.2)';
                });
                
                articleExtractButton.addEventListener('mouseleave', function() {
                    this.style.transform = 'scale(1)';
                    this.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
                });
                
                articleExtractButton.addEventListener('click', function() {
                    if (!chrome.runtime?.id) {
                        console.warn('[articleContent] Extension context invalid');
                        return;
                    }
                    
                    articleExtractButton.disabled = true;
                    articleExtractButton.textContent = 'Extracting...';
                    
                    chrome.storage.sync.get([
                        'removeAds', 'removeNavigation', 'removeFooter', 
                        'removeSidebar', 'removeComments', 'optimizeParagraphs',
                        'deduplicateContent'
                    ], function(data) {
                        const options = {
                            removeAds: data.removeAds !== false,
                            removeNavigation: data.removeNavigation !== false,
                            removeFooter: data.removeFooter !== false,
                            removeSidebar: data.removeSidebar !== false,
                            removeComments: data.removeComments !== false,
                            optimizeParagraphs: data.optimizeParagraphs !== false,
                            mergeShortParagraphs: true
                        };
                        
                        chrome.runtime.sendMessage({
                            action: "extractArticle",
                            options: options
                        }, function(response) {
                            articleExtractButton.disabled = false;
                            getTranslation("extractArticle", function(originalText) {
                                articleExtractButton.textContent = originalText;
                            });
                            
                            if (response && response.success && response.article) {
                                showFloatingPanel(response.article);
                            } else {
                                getTranslation("extractFailed", function(errorMsg) {
                                    alert(errorMsg);
                                });
                            }
                        });
                    });
                });
            });
        }
    } catch (error) {
        console.warn('[articleContent] Error creating article extract button:', error);
    }
}

function showFloatingPanel(article) {
    try {
        if (articleFloatingPanel) {
            document.body.removeChild(articleFloatingPanel);
        }
        
        articleFloatingPanel = document.createElement('div');
        
        getTranslation("previewArticle", function(previewText) {
            getTranslation("exportTxt", function(exportTxtText) {
                getTranslation("exportPdf", function(exportPdfText) {
                    articleFloatingPanel.innerHTML = `
                        <div style="
                            position: fixed;
                            top: 50%;
                            left: 50%;
                            transform: translate(-50%, -50%);
                            z-index: 2147483647;
                            background: white;
                            border-radius: 12px;
                            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
                            padding: 24px;
                            max-width: 500px;
                            width: 90%;
                            max-height: 80vh;
                            overflow-y: auto;
                            font-family: Arial, sans-serif;
                        ">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                                <h3 style="margin: 0; color: #333; font-size: 18px;">Article Info</h3>
                                <button id="closePanelBtn" style="
                                    background: none;
                                    border: none;
                                    font-size: 24px;
                                    cursor: pointer;
                                    color: #999;
                                    padding: 0;
                                    line-height: 1;
                                ">&times;</button>
                            </div>
                            
                            <div style="margin-bottom: 16px;">
                                <p style="margin: 8px 0; color: #666;">
                                    <strong style="color: #333;">Title:</strong> ${article.title || 'Unknown'}
                                </p>
                                <p style="margin: 8px 0; color: #666;">
                                    <strong style="color: #333;">Author:</strong> ${article.author || 'Unknown'}
                                </p>
                                <p style="margin: 8px 0; color: #666;">
                                    <strong style="color: #333;">Word Count:</strong> ${article.wordCount || 0}
                                </p>
                                <p style="margin: 8px 0; color: #666; font-size: 12px;">
                                    <strong style="color: #333;">Source:</strong> 
                                    <a href="${article.sourceUrl}" target="_blank" style="color: ${currentThemeColor}; text-decoration: none;">
                                        ${article.sourceUrl ? article.sourceUrl.substring(0, 50) + '...' : 'Unknown'}
                                    </a>
                                </p>
                            </div>
                            
                            <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                                <button id="previewBtn" style="
                                    flex: 1;
                                    min-width: 100px;
                                    padding: 10px 16px;
                                    background: #f0f0f0;
                                    border: none;
                                    border-radius: 6px;
                                    cursor: pointer;
                                    font-size: 14px;
                                    transition: background 0.3s;
                                ">${previewText}</button>
                                
                                <button id="exportTxtBtn" style="
                                    flex: 1;
                                    min-width: 100px;
                                    padding: 10px 16px;
                                    background: ${currentThemeColor};
                                    color: white;
                                    border: none;
                                    border-radius: 6px;
                                    cursor: pointer;
                                    font-size: 14px;
                                    transition: background 0.3s;
                                ">${exportTxtText}</button>
                                
                                <button id="exportPdfBtn" style="
                                    flex: 1;
                                    min-width: 100px;
                                    padding: 10px 16px;
                                    background: #34495e;
                                    color: white;
                                    border: none;
                                    border-radius: 6px;
                                    cursor: pointer;
                                    font-size: 14px;
                                    transition: background 0.3s;
                                ">${exportPdfText}</button>
                            </div>
                        </div>
                    `;
                    
                    document.body.appendChild(articleFloatingPanel);
                    
                    document.getElementById('closePanelBtn').addEventListener('click', function() {
                        if (articleFloatingPanel && articleFloatingPanel.parentNode) {
                            document.body.removeChild(articleFloatingPanel);
                            articleFloatingPanel = null;
                        }
                    });
                    
                    document.getElementById('previewBtn').addEventListener('click', function() {
                        if (!chrome.runtime?.id) {
                            console.warn('[articleContent] Extension context invalid');
                            return;
                        }
                        chrome.runtime.sendMessage({
                            action: "previewArticle",
                            options: {}
                        });
                    });
                    
                    document.getElementById('exportTxtBtn').addEventListener('click', function() {
                        if (!chrome.runtime?.id) {
                            console.warn('[articleContent] Extension context invalid');
                            return;
                        }
                        chrome.storage.sync.get([
                            'includeTitle', 'includeAuthor', 'includeDate', 
                            'includeSource', 'includeWordCount'
                        ], function(data) {
                            const options = {
                                includeTitle: data.includeTitle !== false,
                                includeAuthor: data.includeAuthor !== false,
                                includeDate: data.includeDate !== false,
                                includeSource: data.includeSource !== false,
                                includeWordCount: data.includeWordCount !== false
                            };
                            
                            chrome.runtime.sendMessage({
                                action: "exportArticle",
                                format: "txt",
                                options: options
                            });
                        });
                    });
                    
                    document.getElementById('exportPdfBtn').addEventListener('click', function() {
                        if (!chrome.runtime?.id) {
                            console.warn('[articleContent] Extension context invalid');
                            return;
                        }
                        chrome.storage.sync.get([
                            'includeTitle', 'includeAuthor', 'includeDate', 
                            'includeSource', 'includeWordCount'
                        ], function(data) {
                            const options = {
                                includeTitle: data.includeTitle !== false,
                                includeAuthor: data.includeAuthor !== false,
                                includeDate: data.includeDate !== false,
                                includeSource: data.includeSource !== false,
                                includeWordCount: data.includeWordCount !== false
                            };
                            
                            chrome.runtime.sendMessage({
                                action: "exportArticle",
                                format: "pdf",
                                options: options
                            });
                        });
                    });
                });
            });
        });
    } catch (error) {
        console.warn('[articleContent] Error showing floating panel:', error);
    }
}

function toggleArticleButton(show) {
    try {
        if (!chrome.runtime?.id) {
            console.warn('[articleContent] Extension context invalid');
            return;
        }

        if (isTwitterPage()) {
            return;
        }

        if (show) {
            if (!articleExtractButton) {
                createArticleExtractButton();
            }
            
            if (articleExtractButton && !document.body.contains(articleExtractButton)) {
                document.body.appendChild(articleExtractButton);
                isButtonVisible = true;
            }
        } else if (articleExtractButton && articleExtractButton.parentNode) {
            articleExtractButton.parentNode.removeChild(articleExtractButton);
            isButtonVisible = false;
        }
    } catch (error) {
        console.warn('[articleContent] Error toggling article button:', error);
    }
}

function updateButtonColor(color) {
    currentThemeColor = color;
    if (articleExtractButton) {
        articleExtractButton.style.backgroundColor = color;
    }
}

try {
    if (chrome.runtime?.id) {
        chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
            try {
                if (!chrome.runtime?.id) {
                    console.warn('[articleContent] Extension context invalid');
                    return;
                }

                if (request.action === "toggleArticleButton") {
                    toggleArticleButton(request.show);
                } else if (request.action === "updateThemeColor") {
                    updateButtonColor(request.color);
                }
            } catch (error) {
                console.warn('[articleContent] Error handling message:', error);
            }
        });
    }
} catch (error) {
    console.warn('[articleContent] Error setting up message listener:', error);
}

try {
    if (chrome.runtime?.id && chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.get(['showArticleButton', 'themeColor'], function(data) {
            const showArticleButton = data.showArticleButton !== false;
            currentThemeColor = data.themeColor || '#1DA1F2';
            
            if (!isTwitterPage()) {
                toggleArticleButton(showArticleButton);
            }
        });
    }
} catch (error) {
    console.warn('[articleContent] Error getting initial storage:', error);
}

let lastUrl = location.href; 
try {
    const observer = new MutationObserver(function() {
        try {
            const url = location.href;
            if (url !== lastUrl) {
                lastUrl = url;
                
                if (articleFloatingPanel && articleFloatingPanel.parentNode) {
                    document.body.removeChild(articleFloatingPanel);
                    articleFloatingPanel = null;
                }
                
                if (!isTwitterPage() && chrome.runtime?.id && chrome.storage && chrome.storage.sync) {
                    chrome.storage.sync.get('showArticleButton', function(data) {
                        const showArticleButton = data.showArticleButton !== false;
                        toggleArticleButton(showArticleButton);
                    });
                }
            }
        } catch (error) {
            console.warn('[articleContent] Error in MutationObserver:', error);
        }
    });

    observer.observe(document, {subtree: true, childList: true});
} catch (error) {
    console.warn('[articleContent] Error setting up MutationObserver:', error);
}

try {
    if (chrome.runtime?.id && chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener(function(changes, namespace) {
            try {
                if (namespace === 'sync') {
                    if (changes.themeColor) {
                        updateButtonColor(changes.themeColor.newValue);
                    }
                }
            } catch (error) {
                console.warn('[articleContent] Error handling storage change:', error);
            }
        });
    }
} catch (error) {
    console.warn('[articleContent] Error setting up storage listener:', error);
}
