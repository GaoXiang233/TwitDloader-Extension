function decodeBase64(str) {
    try {
        return decodeURIComponent(Array.prototype.map.call(atob(str), function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
    } catch (e) {
        console.error('decodeBase64 error:', e);
        try {
            return atob(str);
        } catch (e2) {
            console.error('Fallback atob also failed:', e2);
            return '';
        }
    }
}

let currentArticle = null;
let currentOptions = {};
let currentFormat = 'preview';

document.addEventListener('DOMContentLoaded', function() {
    try {
        var initPromise = initializeI18n();
        initPromise.then(function() {
            initPage();
        }).catch(function(error) {
            console.error('i18n initialization error:', error);
            initPage();
        });
    } catch (e) {
        console.error('Error during init:', e);
        initPage();
    }
});

function initPage() {
    const loading = document.getElementById('loading');
    const error = document.getElementById('error');
    const articleContainer = document.getElementById('articleContainer');
    const errorMessage = document.getElementById('errorMessage');
    
    const exportTxtBtn = document.getElementById('exportTxtBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    const printBtn = document.getElementById('printBtn');
    
    const articleTitle = document.getElementById('articleTitle');
    const articleAuthor = document.getElementById('articleAuthor');
    const articleDate = document.getElementById('articleDate');
    const articleWordCount = document.getElementById('articleWordCount');
    const articleSource = document.getElementById('articleSource');
    const articleContent = document.getElementById('articleContent');
    
    const authorRow = document.getElementById('authorRow');
    const dateRow = document.getElementById('dateRow');
    const wordCountRow = document.getElementById('wordCountRow');
    const sourceRow = document.getElementById('sourceRow');
    
    function showError(message) {
        loading.classList.add('hidden');
        articleContainer.classList.add('hidden');
        error.classList.remove('hidden');
        errorMessage.textContent = message;
    }
    
    function parseUrlData() {
        try {
            const hash = window.location.hash.substring(1);
            if (!hash) {
                return null;
            }
            
            const decoded = decodeBase64(hash);
            if (!decoded) {
                return null;
            }
            return JSON.parse(decoded);
        } catch (e) {
            console.error('Failed to parse URL data:', e);
            return null;
        }
    }
    
    function displayArticle(data) {
        if (!data || !data.article) {
            showError('No article data found');
            return;
        }
        
        currentArticle = data.article;
        currentOptions = data.options || {};
        currentFormat = data.format || 'preview';
        
        updatePageTitle(currentFormat);
        
        articleTitle.textContent = currentArticle.title || 'Untitled';
        
        if (currentOptions.includeAuthor !== false && currentArticle.author) {
            articleAuthor.textContent = currentArticle.author;
            authorRow.classList.remove('hidden');
        }
        
        if (currentOptions.includeDate !== false && currentArticle.publishDate) {
            articleDate.textContent = currentArticle.publishDate;
            dateRow.classList.remove('hidden');
        }
        
        if (currentOptions.includeWordCount !== false && currentArticle.wordCount) {
            articleWordCount.textContent = currentArticle.wordCount;
            wordCountRow.classList.remove('hidden');
        }
        
        if (currentOptions.includeSource !== false && currentArticle.sourceUrl) {
            articleSource.textContent = currentArticle.sourceUrl;
            articleSource.href = currentArticle.sourceUrl;
            sourceRow.classList.remove('hidden');
        }
        
        renderContent(currentArticle.content);
        
        loading.classList.add('hidden');
        error.classList.add('hidden');
        articleContainer.classList.remove('hidden');
    }
    
    function renderContent(content) {
        articleContent.innerHTML = '';
        
        if (!content) {
            return;
        }
        
        const paragraphs = content.split('\n\n');
        
        paragraphs.forEach(function(para) {
            if (para.trim()) {
                const p = document.createElement('p');
                p.textContent = para.trim();
                articleContent.appendChild(p);
            }
        });
    }
    
    function updatePageTitle(format) {
        const pageTitle = document.getElementById('pageTitle');
        
        switch (format) {
            case 'txt':
                pageTitle.textContent = 'Export as TXT';
                document.title = 'Export as TXT - TwitDloader';
                break;
            case 'pdf':
                pageTitle.textContent = 'Export as PDF';
                document.title = 'Export as PDF - TwitDloader';
                break;
            default:
                pageTitle.textContent = 'Article Preview';
                document.title = 'Article Preview - TwitDloader';
        }
    }
    
    const urlData = parseUrlData();
    
    if (urlData) {
        displayArticle(urlData);
    } else {
        try {
            chrome.runtime.sendMessage({action: "getCurrentArticle"}, function(response) {
                if (response && response.article) {
                    displayArticle({
                        article: response.article,
                        options: {},
                        format: 'preview'
                    });
                } else {
                    showError('No article data available. Please extract an article first.');
                }
            });
        } catch (e) {
            console.error('Error getting current article:', e);
            showError('No article data available. Please extract an article first.');
        }
    }
    
    if (exportTxtBtn) {
        exportTxtBtn.addEventListener('click', function() {
            if (!currentArticle) {
                alert('No article to export');
                return;
            }
            
            try {
                ExportUtils.quickSave(currentArticle, 'txt', currentOptions).then(function() {
                    alert('Export successful');
                }).catch(function(e) {
                    console.error('Export failed:', e);
                    alert('Export failed: ' + e.message);
                });
            } catch (e) {
                console.error('Export failed:', e);
                alert('Export failed: ' + e.message);
            }
        });
    }
    
    if (exportPdfBtn) {
        exportPdfBtn.addEventListener('click', function() {
            if (!currentArticle) {
                alert('No article to export');
                return;
            }
            
            alert('To export as PDF, please click the "Print" button and select "Save as PDF" in the print dialog.');
            window.print();
        });
    }
    
    if (printBtn) {
        printBtn.addEventListener('click', function() {
            window.print();
        });
    }
    
    try {
        chrome.storage.sync.get('themeColor', function(data) {
            const themeColor = data.themeColor || '#1DA1F2';
            applyThemeColor(themeColor);
        });
    } catch (e) {
        console.error('Error getting theme color:', e);
    }
    
    function applyThemeColor(color) {
        document.documentElement.style.setProperty('--theme-color', color);
        
        const primaryBtns = document.querySelectorAll('.btn-primary');
        primaryBtns.forEach(function(btn) {
            btn.style.backgroundColor = color;
        });
        
        const headerTitle = document.querySelector('.header-title');
        if (headerTitle) {
            headerTitle.style.color = color;
        }
        
        const icons = document.querySelectorAll('.article-details i');
        icons.forEach(function(icon) {
            icon.style.color = color;
        });
    }
}