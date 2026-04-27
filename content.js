let parseButton;
let currentThemeColor = '#1DA1F2';

function getTranslation(key, callback) {
    try {
        if (!chrome.runtime?.id) {
            console.warn('[content] Extension context invalid, using default text');
            if (callback) callback('Parse Tweet');
            return;
        }

        chrome.runtime.sendMessage({
            action: "getTranslation",
            key: key
        }, function(response) {
            if (chrome.runtime.lastError) {
                console.warn('[content] Runtime error:', chrome.runtime.lastError);
                if (callback) callback('Parse Tweet');
                return;
            }
            if (response && response.translation) {
                if (callback) callback(response.translation);
            } else {
                console.warn('[content] Translation not found for key:', key);
                if (callback) callback('Parse Tweet');
            }
        });
    } catch (error) {
        console.warn('[content] Error getting translation:', error);
        if (callback) callback('Parse Tweet');
    }
}

function createParseButton() {
    try {
        if (!(parseButton instanceof Node)) {
            parseButton = document.createElement('button');
            
            getTranslation("pageParseButton", function(buttonText) {
                parseButton.textContent = buttonText;
                
                parseButton.style.cssText = `
                    background-color: ${currentThemeColor};
                    color: white;
                    border: none;
                    border-radius: 20px;
                    padding: 8px 16px;
                    cursor: pointer;
                    font-size: 14px;
                    margin-bottom: 10px;
                    margin-right: 10px;
                `;
                parseButton.addEventListener('click', function() {
                    if (!chrome.runtime?.id) {
                        console.warn('[content] Extension context invalid');
                        return;
                    }
                    chrome.runtime.sendMessage({action: "parseTwitter", url: window.location.href});
                });
            });
        }
    } catch (error) {
        console.warn('[content] Error creating parse button:', error);
    }
}

function insertParseButton() {
    try {
        const tweetContainer = document.querySelector('article[data-testid="tweet"]');
        if (tweetContainer) {
            const actionsContainer = tweetContainer.querySelector('div[role="group"]');
            if (actionsContainer && parseButton instanceof Node && !actionsContainer.contains(parseButton)) {
                actionsContainer.insertBefore(parseButton, actionsContainer.firstChild);
            }
        }
    } catch (error) {
        console.warn('[content] Error inserting parse button:', error);
    }
}

function toggleParseButton(show) {
    try {
        if (!chrome.runtime?.id) {
            console.warn('[content] Extension context invalid');
            return;
        }

        if (show && isTweetPage()) {
            if (!parseButton) {
                createParseButton();
            }
            insertParseButton();
        } else if (parseButton && parseButton.parentNode) {
            parseButton.parentNode.removeChild(parseButton);
        }
    } catch (error) {
        console.warn('[content] Error toggling parse button:', error);
    }
}

function isTweetPage() {
    return window.location.pathname.includes('/status/');
}

function updateButtonColor(color) {
    currentThemeColor = color;
    if (parseButton) {
        parseButton.style.backgroundColor = color;
    }
}

try {
    if (chrome.runtime?.id) {
        chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
            try {
                if (!chrome.runtime?.id) {
                    console.warn('[content] Extension context invalid');
                    return;
                }

                if (request.action === "togglePageButton") {
                    toggleParseButton(request.show);
                } else if (request.action === "updateThemeColor") {
                    updateButtonColor(request.color);
                }
            } catch (error) {
                console.warn('[content] Error handling message:', error);
            }
        });
    }
} catch (error) {
    console.warn('[content] Error setting up message listener:', error);
}

try {
    if (chrome.runtime?.id && chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.get(['showPageButton', 'themeColor'], function(data) {
            const showPageButton = data.showPageButton !== false;
            currentThemeColor = data.themeColor || '#1DA1F2';
            toggleParseButton(showPageButton);
        });
    }
} catch (error) {
    console.warn('[content] Error getting initial storage:', error);
}

let lastUrl = location.href; 
try {
    const observer = new MutationObserver(function() {
        try {
            const url = location.href;
            if (url !== lastUrl) {
                lastUrl = url;
                if (chrome.runtime?.id && chrome.storage && chrome.storage.sync) {
                    chrome.storage.sync.get('showPageButton', function(data) {
                        const showPageButton = data.showPageButton !== false;
                        toggleParseButton(showPageButton);
                    });
                }
            } else if (isTweetPage()) {
                insertParseButton();
            }
        } catch (error) {
            console.warn('[content] Error in MutationObserver:', error);
        }
    });

    observer.observe(document, {subtree: true, childList: true});
} catch (error) {
    console.warn('[content] Error setting up MutationObserver:', error);
}

try {
    setInterval(function() {
        if (isTweetPage()) {
            insertParseButton();
        }
    }, 1000);
} catch (error) {
    console.warn('[content] Error setting up interval:', error);
}

try {
    if (chrome.runtime?.id && chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener(function(changes, namespace) {
            try {
                if (namespace === 'sync' && changes.language) {
                    if (parseButton instanceof Node) {
                        getTranslation("pageParseButton", function(buttonText) {
                            parseButton.textContent = buttonText;
                        });
                    }
                }
            } catch (error) {
                console.warn('[content] Error handling storage change:', error);
            }
        });
    }
} catch (error) {
    console.warn('[content] Error setting up storage listener:', error);
}
