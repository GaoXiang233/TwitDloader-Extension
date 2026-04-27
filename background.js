// 翻译数据
const translations = {
    'zh-CN': {
        pageParseButton: '解析推文',
        pageBilibiliButton: '解析B站视频'
    },
    'zh-TW': {
        pageParseButton: '解析推文',
        pageBilibiliButton: '解析B站视频'
    },
    'en': {
        pageParseButton: 'Parse Tweet',
        pageBilibiliButton: 'Parse Bilibili Video'
    },
    'ja': {
        pageParseButton: 'ツイートを解析',
        pageBilibiliButton: 'ビリビリ動画を解析'
    },
    'ko': {
        pageParseButton: '트윗 분석',
        pageBilibiliButton: '빌리빌리 비디오 분석'
    },
    'ru': {
        pageParseButton: 'Анализ твита',
        pageBilibiliButton: 'Анализ видео Bilibili'
    },
    'ar': {
        pageParseButton: 'تحليل التغريدة',
        pageBilibiliButton: 'تحليل فيديو Bilibili'
    },
    'fa': {
        pageParseButton: 'تجزیه توییت',
        pageBilibiliButton: 'تحلیل ویدیو Bilibili'
    },
    'fr': {
        pageParseButton: 'Analyser le tweet',
        pageBilibiliButton: 'Analyser la vidéo Bilibili'
    },
    'es': {
        pageParseButton: 'Analizar tweet',
        pageBilibiliButton: 'Analizar video Bilibili'
    },
    'pt': {
        pageParseButton: 'Analisar tweet',
        pageBilibiliButton: 'Analisar vídeo Bilibili'
    }
};

// 消息监听器
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === "parseTwitter") {
        chrome.storage.sync.get(['apiUrl', 'language'], function(data) {
            const userLang = data.language || 'en';
            const apiUrl = data.apiUrl || `https://tweetdown.pages.dev/${userLang}?tweet=`;
            const fullUrl = apiUrl + encodeURIComponent(request.url);
            chrome.tabs.create({ url: fullUrl });
        });
    } else if (request.action === "parseBilibili") {
        chrome.storage.sync.get(['bilibiliApiUrl', 'language'], function(data) {
            const userLang = data.language || 'en';
            // 使用 bilibili 解析 API，这里需要替换为实际的 bilibili 解析 API
            // 目前使用一个示例 URL，实际使用时需要替换为有效的 API
            const apiUrl = data.bilibiliApiUrl || `https://twitdloader.toolooz.com/bilibili?url=`;
            const fullUrl = apiUrl + encodeURIComponent(request.url);
            chrome.tabs.create({ url: fullUrl });
        });
    } else if (request.action === "getTranslation") {
        chrome.storage.sync.get('language', function(data) {
            const lang = data.language || 'en';
            const translation = translations[lang]?.[request.key] || translations['en'][request.key];
            sendResponse({ translation: translation });
        });
        return true;
    }
});

// 标签页更新监听器
chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab.url) {
        if (tab.url.includes('twitter.com') || tab.url.includes('x.com') || tab.url.includes('bilibili.com')) {
            chrome.storage.sync.get('showPageButton', function(data) {
                const showPageButton = data.showPageButton !== false;
                chrome.tabs.sendMessage(tabId, {action: "togglePageButton", show: showPageButton}, function(response) {
                    if (chrome.runtime.lastError) {
                        console.log("Could not establish connection: ", chrome.runtime.lastError.message);
                    }
                });
            });
        }
    }
});