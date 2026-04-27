let currentThemeColor = '#1DA1F2';
let currentArticle = null;

document.addEventListener('DOMContentLoaded', async function() {
    await initializeI18n();
    
    const parseButton = document.getElementById('parseButton');
    const pageButtonToggle = document.getElementById('pageButtonToggle');
    const settingsButton = document.getElementById('settingsButton');
    
    const tabButtons = document.querySelectorAll('.tab-button');
    const twitterTab = document.getElementById('twitterTab');
    const articleTab = document.getElementById('articleTab');
    
    const extractArticleBtn = document.getElementById('extractArticleBtn');
    const articleButtonToggle = document.getElementById('articleButtonToggle');
    const articleInfoCard = document.getElementById('articleInfoCard');
    const previewArticleBtn = document.getElementById('previewArticleBtn');
    const exportTxtBtn = document.getElementById('exportTxtBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    
    chrome.storage.sync.get([
        'showPageButton', 'showArticleButton', 'themeColor'
    ], function(data) {
        pageButtonToggle.checked = data.showPageButton !== false;
        articleButtonToggle.checked = data.showArticleButton !== false;
        
        currentThemeColor = data.themeColor || '#1DA1F2';
        applyThemeColor(currentThemeColor);
    });
    
    chrome.runtime.sendMessage({action: "getCurrentArticle"}, function(response) {
        if (response && response.article) {
            currentArticle = response.article;
            updateArticleInfo(currentArticle);
            articleInfoCard.classList.remove('hidden');
        }
    });
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            
            tabButtons.forEach(btn => btn.classList.remove('active'));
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
    
    parseButton.addEventListener('click', async function() {
        chrome.tabs.query({active: true, currentWindow: true}, async function(tabs) {
            const currentUrl = tabs[0].url;
            if (currentUrl.includes('twitter.com') || currentUrl.includes('x.com')) {
                chrome.runtime.sendMessage({action: "parseTwitter", url: currentUrl});
            } else {
                const errorMessage = await getMessage('useOnTwitter');
                alert(errorMessage);
            }
        });
    });
    
    pageButtonToggle.addEventListener('change', function() {
        const showPageButton = pageButtonToggle.checked;
        chrome.storage.sync.set({showPageButton: showPageButton});
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {action: "togglePageButton", show: showPageButton}, function(response) {
                if (chrome.runtime.lastError) {
                    console.log("Could not establish connection: ", chrome.runtime.lastError.message);
                }
            });
        });
        applyThemeColor(currentThemeColor);
    });
    
    settingsButton.addEventListener('click', function() {
        chrome.runtime.openOptionsPage();
    });
    
    extractArticleBtn.addEventListener('click', async function() {
        extractArticleBtn.disabled = true;
        extractArticleBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Extracting...';
        
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            const currentUrl = tabs[0].url;
            
            if (currentUrl.includes('twitter.com') || currentUrl.includes('x.com')) {
                extractArticleBtn.disabled = false;
                extractArticleBtn.innerHTML = '<i class="fas fa-magic"></i> <span data-i18n="extractArticle">Extract Article</span>';
                initializeI18n();
                alert('Article extraction is not available on Twitter/X pages. Please use the Tweet parse feature instead.');
                return;
            }
            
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
                }, async function(response) {
                    extractArticleBtn.disabled = false;
                    extractArticleBtn.innerHTML = '<i class="fas fa-magic"></i> <span data-i18n="extractArticle">Extract Article</span>';
                    initializeI18n();
                    
                    if (response && response.success && response.article) {
                        currentArticle = response.article;
                        updateArticleInfo(currentArticle);
                        articleInfoCard.classList.remove('hidden');
                        
                        const successMsg = await getMessage('articleExtracted');
                        alert(successMsg);
                    } else {
                        const errorMsg = await getMessage('extractFailed');
                        alert(errorMsg);
                    }
                });
            });
        });
    });
    
    articleButtonToggle.addEventListener('change', function() {
        const showArticleButton = articleButtonToggle.checked;
        chrome.storage.sync.set({showArticleButton: showArticleButton});
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {action: "toggleArticleButton", show: showArticleButton}, function(response) {
                if (chrome.runtime.lastError) {
                    console.log("Could not establish connection for article button: ", chrome.runtime.lastError.message);
                }
            });
        });
        applyThemeColor(currentThemeColor);
    });
    
    previewArticleBtn.addEventListener('click', function() {
        if (!currentArticle) {
            alert('No article to preview. Please extract an article first.');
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
                action: "previewArticle",
                options: options
            });
        });
    });
    
    exportTxtBtn.addEventListener('click', function() {
        if (!currentArticle) {
            alert('No article to export. Please extract an article first.');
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
    
    exportPdfBtn.addEventListener('click', function() {
        if (!currentArticle) {
            alert('No article to export. Please extract an article first.');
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
    
    function updateArticleInfo(article) {
        const titleEl = document.getElementById('articleTitle');
        const authorEl = document.getElementById('articleAuthor');
        const wordCountEl = document.getElementById('articleWordCount');
        
        titleEl.textContent = article.title || 'Unknown';
        authorEl.textContent = article.author || 'Unknown';
        wordCountEl.textContent = article.wordCount || 0;
    }
    
    function applyThemeColor(color) {
        currentThemeColor = color;
        
        document.querySelectorAll('button:not(.tab-button):not(.settings-button), .switch input:checked + .slider, a').forEach(el => {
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
                const parentSwitch = el.closest('.switch');
                const checkbox = parentSwitch.querySelector('input[type="checkbox"]');
                if (checkbox) {
                    el.style.backgroundColor = checkbox.checked ? color : '#ccc';
                }
            } else if (el.tagName === 'A') {
                el.style.color = color;
            }
        });
        
        document.querySelectorAll('.tab-button.active').forEach(btn => {
            btn.style.color = color;
        });
        
        document.querySelectorAll('.settings-button').forEach(btn => {
            btn.style.color = color;
        });
        
        document.querySelectorAll('.card-header i').forEach(icon => {
            icon.style.color = color;
        });
    }
});