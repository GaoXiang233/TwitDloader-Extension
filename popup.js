var currentThemeColor = '#1DA1F2';
var currentArticle = null;

document.addEventListener('DOMContentLoaded', function() {
    console.log('[Popup] DOMContentLoaded event fired');
    
    var parseButton = document.getElementById('parseButton');
    var pageButtonToggle = document.getElementById('pageButtonToggle');
    var settingsButton = document.getElementById('settingsButton');
    
    var tabButtons = document.querySelectorAll('.tab-button');
    var twitterTab = document.getElementById('twitterTab');
    var articleTab = document.getElementById('articleTab');
    
    var extractArticleBtn = document.getElementById('extractArticleBtn');
    var articleButtonToggle = document.getElementById('articleButtonToggle');
    var articleInfoCard = document.getElementById('articleInfoCard');
    var previewArticleBtn = document.getElementById('previewArticleBtn');
    var exportTxtBtn = document.getElementById('exportTxtBtn');
    var exportPdfBtn = document.getElementById('exportPdfBtn');
    
    console.log('[Popup] Initializing i18n...');
    try {
        if (typeof initializeI18n === 'function') {
            initializeI18n(function() {
                console.log('[Popup] i18n initialization complete');
                initPopup();
            });
        } else {
            console.error('[Popup] initializeI18n is not a function:', typeof initializeI18n);
            initPopup();
        }
    } catch (e) {
        console.error('[Popup] Error during i18n init:', e);
        initPopup();
    }
    
    function initPopup() {
        console.log('[Popup] initPopup called');
        
        try {
            chrome.storage.sync.get([
                'showPageButton', 'showArticleButton', 'themeColor'
            ], function(data) {
                console.log('[Popup] Got storage data:', data);
                pageButtonToggle.checked = data.showPageButton !== false;
                articleButtonToggle.checked = data.showArticleButton !== false;
                
                currentThemeColor = data.themeColor || '#1DA1F2';
                applyThemeColor(currentThemeColor);
            });
        } catch (e) {
            console.error('[Popup] Error getting storage:', e);
        }
        
        try {
            chrome.runtime.sendMessage({action: "getCurrentArticle"}, function(response) {
                console.log('[Popup] getCurrentArticle response:', response);
                if (response && response.article) {
                    currentArticle = response.article;
                    updateArticleInfo(currentArticle);
                    articleInfoCard.classList.remove('hidden');
                }
            });
        } catch (e) {
            console.error('[Popup] Error getting current article:', e);
        }
        
        tabButtons.forEach(function(button) {
            button.addEventListener('click', function() {
                var tabName = this.getAttribute('data-tab');
                console.log('[Popup] Tab clicked:', tabName);
                
                tabButtons.forEach(function(btn) { btn.classList.remove('active'); });
                this.classList.add('active');
                
                twitterTab.classList.remove('active');
                articleTab.classList.remove('active');
                
                if (tabName === 'twitter') {
                    twitterTab.classList.add('active');
                } else if (tabName === 'article') {
                    articleTab.classList.add('active');
                }
                
                applyThemeColor(currentThemeColor);
            });
        });
        
        parseButton.addEventListener('click', function() {
            console.log('[Popup] parseButton clicked');
            try {
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    var currentUrl = tabs[0].url;
                    console.log('[Popup] Current URL:', currentUrl);
                    
                    if (currentUrl.includes('twitter.com') || currentUrl.includes('x.com')) {
                        chrome.runtime.sendMessage({action: "parseTwitter", url: currentUrl});
                    } else {
                        getMessage('useOnTwitter', function(errorMessage) {
                            alert(errorMessage);
                        });
                    }
                });
            } catch (e) {
                console.error('[Popup] Error in parseButton click:', e);
            }
        });
        
        pageButtonToggle.addEventListener('change', function() {
            var showPageButton = pageButtonToggle.checked;
            console.log('[Popup] pageButtonToggle changed:', showPageButton);
            
            try {
                chrome.storage.sync.set({showPageButton: showPageButton});
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    chrome.tabs.sendMessage(tabs[0].id, {action: "togglePageButton", show: showPageButton}, function(response) {
                        if (chrome.runtime.lastError) {
                            console.log("[Popup] Could not establish connection: ", chrome.runtime.lastError.message);
                        }
                    });
                });
            } catch (e) {
                console.error('[Popup] Error in pageButtonToggle:', e);
            }
            
            applyThemeColor(currentThemeColor);
        });
        
        settingsButton.addEventListener('click', function() {
            console.log('[Popup] settingsButton clicked');
            try {
                chrome.runtime.openOptionsPage();
            } catch (e) {
                console.error('[Popup] Error opening options:', e);
            }
        });
        
        extractArticleBtn.addEventListener('click', function() {
            console.log('[Popup] extractArticleBtn clicked');
            extractArticleBtn.disabled = true;
            extractArticleBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Extracting...';
            
            try {
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    var currentUrl = tabs[0].url;
                    console.log('[Popup] Current URL for extraction:', currentUrl);
                    
                    if (currentUrl.includes('twitter.com') || currentUrl.includes('x.com')) {
                        extractArticleBtn.disabled = false;
                        extractArticleBtn.innerHTML = '<i class="fas fa-magic"></i> <span data-i18n="extractArticle">Extract Article</span>';
                        if (typeof initializeI18n === 'function') {
                            initializeI18n();
                        }
                        alert('Article extraction is not available on Twitter/X pages. Please use the Tweet parse feature instead.');
                        return;
                    }
                    
                    chrome.storage.sync.get([
                        'removeAds', 'removeNavigation', 'removeFooter', 
                        'removeSidebar', 'removeComments', 'optimizeParagraphs',
                        'deduplicateContent'
                    ], function(data) {
                        var options = {
                            removeAds: data.removeAds !== false,
                            removeNavigation: data.removeNavigation !== false,
                            removeFooter: data.removeFooter !== false,
                            removeSidebar: data.removeSidebar !== false,
                            removeComments: data.removeComments !== false,
                            optimizeParagraphs: data.optimizeParagraphs !== false,
                            mergeShortParagraphs: true
                        };
                        
                        console.log('[Popup] Extracting article with options:', options);
                        
                        chrome.runtime.sendMessage({
                            action: "extractArticle",
                            options: options
                        }, function(response) {
                            console.log('[Popup] extractArticle response:', response);
                            
                            extractArticleBtn.disabled = false;
                            extractArticleBtn.innerHTML = '<i class="fas fa-magic"></i> <span data-i18n="extractArticle">Extract Article</span>';
                            if (typeof initializeI18n === 'function') {
                                initializeI18n();
                            }
                            
                            if (response && response.success && response.article) {
                                currentArticle = response.article;
                                updateArticleInfo(currentArticle);
                                articleInfoCard.classList.remove('hidden');
                                
                                getMessage('articleExtracted', function(successMsg) {
                                    alert(successMsg);
                                });
                            } else {
                                getMessage('extractFailed', function(errorMsg) {
                                    alert(errorMsg);
                                });
                            }
                        });
                    });
                });
            } catch (e) {
                console.error('[Popup] Error in extractArticleBtn click:', e);
                extractArticleBtn.disabled = false;
                extractArticleBtn.innerHTML = '<i class="fas fa-magic"></i> <span data-i18n="extractArticle">Extract Article</span>';
            }
        });
        
        articleButtonToggle.addEventListener('change', function() {
            var showArticleButton = articleButtonToggle.checked;
            console.log('[Popup] articleButtonToggle changed:', showArticleButton);
            
            try {
                chrome.storage.sync.set({showArticleButton: showArticleButton});
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    chrome.tabs.sendMessage(tabs[0].id, {action: "toggleArticleButton", show: showArticleButton}, function(response) {
                        if (chrome.runtime.lastError) {
                            console.log("[Popup] Could not establish connection for article button: ", chrome.runtime.lastError.message);
                        }
                    });
                });
            } catch (e) {
                console.error('[Popup] Error in articleButtonToggle:', e);
            }
            
            applyThemeColor(currentThemeColor);
        });
        
        previewArticleBtn.addEventListener('click', function() {
            console.log('[Popup] previewArticleBtn clicked');
            if (!currentArticle) {
                alert('No article to preview. Please extract an article first.');
                return;
            }
            
            try {
                chrome.storage.sync.get([
                    'includeTitle', 'includeAuthor', 'includeDate', 
                    'includeSource', 'includeWordCount'
                ], function(data) {
                    var options = {
                        includeTitle: data.includeTitle !== false,
                        includeAuthor: data.includeAuthor !== false,
                        includeDate: data.includeDate !== false,
                        includeSource: data.includeSource !== false,
                        includeWordCount: data.includeWordCount !== false
                    };
                    
                    console.log('[Popup] Previewing article with options:', options);
                    
                    chrome.runtime.sendMessage({
                        action: "previewArticle",
                        options: options
                    });
                });
            } catch (e) {
                console.error('[Popup] Error in previewArticleBtn click:', e);
            }
        });
        
        exportTxtBtn.addEventListener('click', function() {
            console.log('[Popup] exportTxtBtn clicked');
            if (!currentArticle) {
                alert('No article to export. Please extract an article first.');
                return;
            }
            
            try {
                chrome.storage.sync.get([
                    'includeTitle', 'includeAuthor', 'includeDate', 
                    'includeSource', 'includeWordCount'
                ], function(data) {
                    var options = {
                        includeTitle: data.includeTitle !== false,
                        includeAuthor: data.includeAuthor !== false,
                        includeDate: data.includeDate !== false,
                        includeSource: data.includeSource !== false,
                        includeWordCount: data.includeWordCount !== false
                    };
                    
                    console.log('[Popup] Exporting TXT with options:', options);
                    
                    chrome.runtime.sendMessage({
                        action: "exportArticle",
                        format: "txt",
                        options: options
                    });
                });
            } catch (e) {
                console.error('[Popup] Error in exportTxtBtn click:', e);
            }
        });
        
        exportPdfBtn.addEventListener('click', function() {
            console.log('[Popup] exportPdfBtn clicked');
            if (!currentArticle) {
                alert('No article to export. Please extract an article first.');
                return;
            }
            
            try {
                chrome.storage.sync.get([
                    'includeTitle', 'includeAuthor', 'includeDate', 
                    'includeSource', 'includeWordCount'
                ], function(data) {
                    var options = {
                        includeTitle: data.includeTitle !== false,
                        includeAuthor: data.includeAuthor !== false,
                        includeDate: data.includeDate !== false,
                        includeSource: data.includeSource !== false,
                        includeWordCount: data.includeWordCount !== false
                    };
                    
                    console.log('[Popup] Exporting PDF with options:', options);
                    
                    chrome.runtime.sendMessage({
                        action: "exportArticle",
                        format: "pdf",
                        options: options
                    });
                });
            } catch (e) {
                console.error('[Popup] Error in exportPdfBtn click:', e);
            }
        });
    }
    
    function updateArticleInfo(article) {
        var titleEl = document.getElementById('articleTitle');
        var authorEl = document.getElementById('articleAuthor');
        var wordCountEl = document.getElementById('articleWordCount');
        
        if (titleEl) titleEl.textContent = article.title || 'Unknown';
        if (authorEl) authorEl.textContent = article.author || 'Unknown';
        if (wordCountEl) wordCountEl.textContent = article.wordCount || 0;
    }
    
    function applyThemeColor(color) {
        currentThemeColor = color;
        
        var elements = document.querySelectorAll('button:not(.tab-button):not(.settings-button), .switch input:checked + .slider, a');
        elements.forEach(function(el) {
            if (el.tagName === 'BUTTON') {
                if (el.classList.contains('secondary-btn')) {
                    el.style.backgroundColor = '#6c757d';
                } else if (el.classList.contains('info-btn')) {
                    el.style.backgroundColor = '#17a2b8';
                } else if (el.classList.contains('success-btn')) {
                    el.style.backgroundColor = '#28a745';
                } else if (!el.classList.contains('settings-button') && !el.classList.contains('tab-button')) {
                    el.style.backgroundColor = color;
                }
            } else if (el.classList.contains('slider')) {
                var parentSwitch = el.closest('.switch');
                if (parentSwitch) {
                    var checkbox = parentSwitch.querySelector('input[type="checkbox"]');
                    if (checkbox) {
                        el.style.backgroundColor = checkbox.checked ? color : '#ccc';
                    }
                }
            } else if (el.tagName === 'A') {
                el.style.color = color;
            }
        });
        
        var activeTabs = document.querySelectorAll('.tab-button.active');
        activeTabs.forEach(function(btn) {
            btn.style.color = color;
        });
        
        var settingsButtons = document.querySelectorAll('.settings-button');
        settingsButtons.forEach(function(btn) {
            btn.style.color = color;
        });
        
        var headerIcons = document.querySelectorAll('.card-header i');
        headerIcons.forEach(function(icon) {
            icon.style.color = color;
        });
    }
});