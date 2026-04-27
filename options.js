document.addEventListener('DOMContentLoaded', function() {
    initializeI18n(function() {
        console.log('[Options] i18n initialized');
    });
    
    const apiUrlInput = document.getElementById('apiUrl');
    const languageSelect = document.getElementById('language');
    const themeColorSelect = document.getElementById('themeColor');
    const saveButton = document.getElementById('saveButton');

    const showArticleButton = document.getElementById('showArticleButton');
    const removeAds = document.getElementById('removeAds');
    const removeNavigation = document.getElementById('removeNavigation');
    const removeFooter = document.getElementById('removeFooter');
    const removeSidebar = document.getElementById('removeSidebar');
    const removeComments = document.getElementById('removeComments');
    const optimizeParagraphs = document.getElementById('optimizeParagraphs');
    const deduplicateContent = document.getElementById('deduplicateContent');
    const includeTitle = document.getElementById('includeTitle');
    const includeAuthor = document.getElementById('includeAuthor');
    const includeDate = document.getElementById('includeDate');
    const includeSource = document.getElementById('includeSource');
    const includeWordCount = document.getElementById('includeWordCount');

    chrome.storage.sync.get([
        'apiUrl', 'themeColor', 'language',
        'showArticleButton',
        'removeAds', 'removeNavigation', 'removeFooter', 'removeSidebar', 'removeComments',
        'optimizeParagraphs', 'deduplicateContent',
        'includeTitle', 'includeAuthor', 'includeDate', 'includeSource', 'includeWordCount'
    ], function(data) {
        const defaultLang = getPreferredLanguage();
        languageSelect.value = data.language || defaultLang;
        
        const defaultApiUrl = `https://twitdloader.toolooz.com/${languageSelect.value}?tweet=`;
        apiUrlInput.value = data.apiUrl || defaultApiUrl;
        
        themeColorSelect.value = data.themeColor || '#1DA1F2';
        applyThemeColor(themeColorSelect.value);

        showArticleButton.checked = data.showArticleButton !== false;
        removeAds.checked = data.removeAds !== false;
        removeNavigation.checked = data.removeNavigation !== false;
        removeFooter.checked = data.removeFooter !== false;
        removeSidebar.checked = data.removeSidebar !== false;
        removeComments.checked = data.removeComments !== false;
        optimizeParagraphs.checked = data.optimizeParagraphs !== false;
        deduplicateContent.checked = data.deduplicateContent !== false;
        includeTitle.checked = data.includeTitle !== false;
        includeAuthor.checked = data.includeAuthor !== false;
        includeDate.checked = data.includeDate !== false;
        includeSource.checked = data.includeSource !== false;
        includeWordCount.checked = data.includeWordCount !== false;
    });

    languageSelect.addEventListener('change', function() {
        const newLang = this.value;
        const newApiUrl = `https://twitdloader.toolooz.com/${newLang}?tweet=`;
        apiUrlInput.value = newApiUrl;
    });

    saveButton.addEventListener('click', function() {
        const apiUrl = apiUrlInput.value;
        const language = languageSelect.value;
        const themeColor = themeColorSelect.value;

        const settings = {
            apiUrl: apiUrl,
            language: language,
            themeColor: themeColor,
            showArticleButton: showArticleButton.checked,
            removeAds: removeAds.checked,
            removeNavigation: removeNavigation.checked,
            removeFooter: removeFooter.checked,
            removeSidebar: removeSidebar.checked,
            removeComments: removeComments.checked,
            optimizeParagraphs: optimizeParagraphs.checked,
            deduplicateContent: deduplicateContent.checked,
            includeTitle: includeTitle.checked,
            includeAuthor: includeAuthor.checked,
            includeDate: includeDate.checked,
            includeSource: includeSource.checked,
            includeWordCount: includeWordCount.checked
        };

        chrome.storage.sync.set(settings, function() {
            initializeI18n(function() {
                getMessage('settingsSaved', function(savedMessage) {
                    alert(savedMessage);
                    applyThemeColor(themeColor);

                    chrome.runtime.sendMessage({
                        action: "updateThemeColor",
                        color: themeColor
                    });
                });
            });
        });
    });

    themeColorSelect.addEventListener('change', function() {
        applyThemeColor(this.value);
    });

    function applyThemeColor(color) {
        document.querySelectorAll('h2').forEach(h2 => h2.style.color = color);
        document.querySelectorAll('h3').forEach(h3 => h3.style.color = color);
        saveButton.style.backgroundColor = color;
        
        document.querySelectorAll('.switch input:checked + .slider').forEach(slider => {
            slider.style.backgroundColor = color;
        });
    }

    document.querySelectorAll('.switch input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const slider = this.nextElementSibling;
            if (this.checked) {
                slider.style.backgroundColor = themeColorSelect.value;
            } else {
                slider.style.backgroundColor = '#ccc';
            }
        });
    });
});