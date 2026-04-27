// ==================== 日志系统 ====================
const Logger = {
    prefix: '[TwitDloader]',
    
    info: function(...args) {
        console.log(`${this.prefix} [INFO]`, ...args);
    },
    
    warn: function(...args) {
        console.warn(`${this.prefix} [WARN]`, ...args);
    },
    
    error: function(...args) {
        console.error(`${this.prefix} [ERROR]`, ...args);
    },
    
    debug: function(...args) {
        console.debug(`${this.prefix} [DEBUG]`, ...args);
    }
};

// ==================== 配置系统 ====================
const Config = {
    // 默认推特 API URL
    defaultTwitterApiUrl: 'https://tweetdown.pages.dev/',
    
    // 默认 B 站 API URL - 使用一个更通用的解析服务示例
    // 注意：实际使用时需要替换为有效的 B 站解析 API
    defaultBilibiliApiUrl: 'https://twitdloader.toolooz.com/bilibili?url=',
    
    // 支持的 B 站域名
    bilibiliDomains: [
        'bilibili.com',
        'www.bilibili.com',
        't.bilibili.com',
        'space.bilibili.com',
        'm.bilibili.com'
    ],
    
    // 支持的推特域名
    twitterDomains: [
        'twitter.com',
        'x.com'
    ]
};

// ==================== 工具函数 ====================
const Utils = {
    // 检查是否为有效的 URL
    isValidUrl: function(url) {
        try {
            new URL(url);
            return true;
        } catch (error) {
            Logger.error('无效的 URL:', url, error);
            return false;
        }
    },
    
    // 检查 URL 是否属于 B 站
    isBilibiliUrl: function(url) {
        try {
            const urlObj = new URL(url);
            return Config.bilibiliDomains.some(domain => urlObj.hostname.includes(domain));
        } catch (error) {
            Logger.error('检查 B 站 URL 时出错:', error);
            return false;
        }
    },
    
    // 检查 URL 是否属于推特
    isTwitterUrl: function(url) {
        try {
            const urlObj = new URL(url);
            return Config.twitterDomains.some(domain => urlObj.hostname.includes(domain));
        } catch (error) {
            Logger.error('检查推特 URL 时出错:', error);
            return false;
        }
    },
    
    // 从 B 站 URL 中提取视频 ID
    extractBilibiliVideoId: function(url) {
        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            
            // 匹配 BV 号格式
            const bvMatch = pathname.match(/\/video\/(BV[a-zA-Z0-9]+)/);
            if (bvMatch) {
                Logger.debug('提取到 BV 号:', bvMatch[1]);
                return bvMatch[1];
            }
            
            // 匹配 av 号格式
            const avMatch = pathname.match(/\/video\/av(\d+)/);
            if (avMatch) {
                Logger.debug('提取到 av 号:', avMatch[1]);
                return 'av' + avMatch[1];
            }
            
            // 匹配动态中的视频
            const statusMatch = pathname.match(/\/status\/(\d+)/);
            if (statusMatch && urlObj.hostname.includes('t.bilibili.com')) {
                Logger.debug('提取到动态 ID:', statusMatch[1]);
                return 'status' + statusMatch[1];
            }
            
            Logger.warn('未能从 URL 中提取视频 ID:', url);
            return null;
        } catch (error) {
            Logger.error('提取 B 站视频 ID 时出错:', error);
            return null;
        }
    },
    
    // 获取当前时间戳
    getTimestamp: function() {
        return new Date().toISOString();
    }
};

// ==================== 翻译数据 ====================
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

// ==================== 错误处理系统 ====================
const ErrorHandler = {
    // 错误类型枚举
    ErrorType: {
        INVALID_URL: 'INVALID_URL',
        API_ERROR: 'API_ERROR',
        NETWORK_ERROR: 'NETWORK_ERROR',
        PERMISSION_ERROR: 'PERMISSION_ERROR',
        UNKNOWN_ERROR: 'UNKNOWN_ERROR'
    },
    
    // 创建错误对象
    createError: function(type, message, details = {}) {
        return {
            type: type,
            message: message,
            details: details,
            timestamp: Utils.getTimestamp()
        };
    },
    
    // 处理错误
    handleError: function(error, context = '') {
        Logger.error(`[${context}]`, error);
        
        // 可以在这里添加错误上报逻辑
        // 例如：发送错误到分析服务
        
        return error;
    }
};

// ==================== 消息监听器 ====================
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    Logger.info('收到消息:', request.action, '来自:', sender.tab ? sender.tab.url : '扩展内部');
    Logger.debug('完整请求:', request);
    
    try {
        if (request.action === "parseTwitter") {
            handleParseTwitter(request, sendResponse);
        } else if (request.action === "parseBilibili") {
            handleParseBilibili(request, sendResponse);
        } else if (request.action === "getTranslation") {
            handleGetTranslation(request, sendResponse);
            return true; // 保持消息通道开放
        } else if (request.action === "ping") {
            // 健康检查
            sendResponse({ status: 'ok', timestamp: Utils.getTimestamp() });
        } else {
            Logger.warn('未知的消息动作:', request.action);
            sendResponse({ 
                success: false, 
                error: ErrorHandler.createError(
                    ErrorHandler.ErrorType.UNKNOWN_ERROR,
                    '未知的消息动作',
                    { action: request.action }
                )
            });
        }
    } catch (error) {
        const handledError = ErrorHandler.handleError(error, '消息处理');
        sendResponse({ 
            success: false, 
            error: ErrorHandler.createError(
                ErrorHandler.ErrorType.UNKNOWN_ERROR,
                '消息处理失败',
                { originalError: error.message }
            )
        });
    }
});

// ==================== 处理函数 ====================

/**
 * 处理推特解析请求
 */
function handleParseTwitter(request, sendResponse) {
    Logger.info('开始处理推特解析请求');
    Logger.debug('请求 URL:', request.url);
    
    // 验证 URL
    if (!Utils.isValidUrl(request.url)) {
        const error = ErrorHandler.createError(
            ErrorHandler.ErrorType.INVALID_URL,
            '无效的推特 URL',
            { url: request.url }
        );
        Logger.error('推特 URL 验证失败:', error);
        sendResponse({ success: false, error: error });
        return;
    }
    
    // 验证是否为推特 URL
    if (!Utils.isTwitterUrl(request.url)) {
        const error = ErrorHandler.createError(
            ErrorHandler.ErrorType.INVALID_URL,
            '不是有效的推特 URL',
            { url: request.url }
        );
        Logger.error('URL 不是推特域名:', error);
        sendResponse({ success: false, error: error });
        return;
    }
    
    // 获取配置
    chrome.storage.sync.get(['apiUrl', 'language'], function(data) {
        const userLang = data.language || 'en';
        const apiUrl = data.apiUrl || `${Config.defaultTwitterApiUrl}${userLang}?tweet=`;
        
        Logger.info('使用推特 API URL:', apiUrl);
        Logger.debug('用户语言:', userLang);
        
        // 构建完整 URL
        const fullUrl = apiUrl + encodeURIComponent(request.url);
        Logger.info('构建的完整 URL:', fullUrl);
        
        // 打开新标签页
        chrome.tabs.create({ url: fullUrl }, function(tab) {
            if (chrome.runtime.lastError) {
                const error = ErrorHandler.createError(
                    ErrorHandler.ErrorType.PERMISSION_ERROR,
                    '创建标签页失败',
                    { originalError: chrome.runtime.lastError.message }
                );
                Logger.error('创建标签页失败:', error);
                sendResponse({ success: false, error: error });
            } else {
                Logger.info('成功创建标签页，标签页 ID:', tab.id);
                sendResponse({ 
                    success: true, 
                    data: { 
                        tabId: tab.id,
                        url: fullUrl,
                        timestamp: Utils.getTimestamp()
                    }
                });
            }
        });
    });
}

/**
 * 处理 B 站解析请求
 */
function handleParseBilibili(request, sendResponse) {
    Logger.info('开始处理 B 站解析请求');
    Logger.debug('请求 URL:', request.url);
    
    // 验证 URL
    if (!Utils.isValidUrl(request.url)) {
        const error = ErrorHandler.createError(
            ErrorHandler.ErrorType.INVALID_URL,
            '无效的 B 站 URL',
            { url: request.url }
        );
        Logger.error('B 站 URL 验证失败:', error);
        sendResponse({ success: false, error: error });
        return;
    }
    
    // 验证是否为 B 站 URL
    if (!Utils.isBilibiliUrl(request.url)) {
        const error = ErrorHandler.createError(
            ErrorHandler.ErrorType.INVALID_URL,
            '不是有效的 B 站 URL',
            { url: request.url }
        );
        Logger.error('URL 不是 B 站域名:', error);
        sendResponse({ success: false, error: error });
        return;
    }
    
    // 提取视频 ID（用于调试和日志）
    const videoId = Utils.extractBilibiliVideoId(request.url);
    Logger.info('提取到的视频 ID:', videoId);
    
    // 获取配置
    chrome.storage.sync.get(['bilibiliApiUrl', 'language'], function(data) {
        const userLang = data.language || 'en';
        const apiUrl = data.bilibiliApiUrl || Config.defaultBilibiliApiUrl;
        
        Logger.info('使用 B 站 API URL:', apiUrl);
        Logger.debug('用户语言:', userLang);
        
        // 警告：如果使用的是默认 API URL，可能需要提示用户配置
        if (!data.bilibiliApiUrl) {
            Logger.warn('⚠️ 警告：使用默认 B 站 API URL，可能需要配置有效的 API');
            Logger.warn('⚠️ 请在扩展设置中配置有效的 B 站解析 API');
        }
        
        // 构建完整 URL
        const fullUrl = apiUrl + encodeURIComponent(request.url);
        Logger.info('构建的完整 URL:', fullUrl);
        
        // 记录详细信息，方便调试
        Logger.debug('解析详情:', {
            originalUrl: request.url,
            apiUrl: apiUrl,
            fullUrl: fullUrl,
            videoId: videoId,
            language: userLang,
            timestamp: Utils.getTimestamp()
        });
        
        // 打开新标签页
        chrome.tabs.create({ url: fullUrl }, function(tab) {
            if (chrome.runtime.lastError) {
                const error = ErrorHandler.createError(
                    ErrorHandler.ErrorType.PERMISSION_ERROR,
                    '创建标签页失败',
                    { originalError: chrome.runtime.lastError.message }
                );
                Logger.error('创建标签页失败:', error);
                sendResponse({ success: false, error: error });
            } else {
                Logger.info('成功创建标签页，标签页 ID:', tab.id);
                sendResponse({ 
                    success: true, 
                    data: { 
                        tabId: tab.id,
                        url: fullUrl,
                        videoId: videoId,
                        timestamp: Utils.getTimestamp()
                    }
                });
            }
        });
    });
}

/**
 * 处理获取翻译请求
 */
function handleGetTranslation(request, sendResponse) {
    Logger.debug('获取翻译，键:', request.key);
    
    chrome.storage.sync.get('language', function(data) {
        const lang = data.language || 'en';
        Logger.debug('使用语言:', lang);
        
        const translation = translations[lang]?.[request.key] || translations['en'][request.key];
        Logger.debug('翻译结果:', translation);
        
        if (!translation) {
            Logger.warn('未找到翻译，键:', request.key, '语言:', lang);
        }
        
        sendResponse({ translation: translation });
    });
}

// ==================== 标签页更新监听器 ====================
chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab.url) {
        Logger.debug('标签页更新完成，ID:', tabId, 'URL:', tab.url);
        
        // 检查是否为支持的域名
        const isSupportedDomain = Utils.isTwitterUrl(tab.url) || Utils.isBilibiliUrl(tab.url);
        
        if (isSupportedDomain) {
            Logger.info('检测到支持的域名，准备显示页面按钮');
            
            chrome.storage.sync.get('showPageButton', function(data) {
                const showPageButton = data.showPageButton !== false;
                Logger.debug('页面按钮设置:', showPageButton);
                
                chrome.tabs.sendMessage(tabId, {action: "togglePageButton", show: showPageButton}, function(response) {
                    if (chrome.runtime.lastError) {
                        Logger.warn('无法建立连接:', chrome.runtime.lastError.message);
                    } else {
                        Logger.debug('页面按钮消息发送成功');
                    }
                });
            });
        }
    }
});

// ==================== 扩展安装/更新监听器 ====================
chrome.runtime.onInstalled.addListener(function(details) {
    Logger.info('扩展安装/更新:', details.reason);
    Logger.debug('详细信息:', details);
    
    // 初始化默认设置
    chrome.storage.sync.get(['apiUrl', 'bilibiliApiUrl', 'language', 'themeColor', 'showPageButton'], function(data) {
        const defaultLang = navigator.language || 'en';
        
        // 设置默认值
        const defaults = {
            apiUrl: data.apiUrl || `${Config.defaultTwitterApiUrl}${defaultLang}?tweet=`,
            bilibiliApiUrl: data.bilibiliApiUrl || Config.defaultBilibiliApiUrl,
            language: data.language || defaultLang,
            themeColor: data.themeColor || '#1DA1F2',
            showPageButton: data.showPageButton !== false
        };
        
        Logger.info('初始化默认设置:', defaults);
        
        chrome.storage.sync.set(defaults, function() {
            if (chrome.runtime.lastError) {
                Logger.error('初始化设置失败:', chrome.runtime.lastError);
            } else {
                Logger.info('设置初始化完成');
            }
        });
    });
});

// ==================== 导出（用于调试） ====================
// 在控制台可以通过 chrome.extension.getBackgroundPage() 访问这些对象
window.Logger = Logger;
window.Config = Config;
window.Utils = Utils;
window.ErrorHandler = ErrorHandler;

Logger.info('背景脚本初始化完成');
Logger.info('支持的 B 站域名:', Config.bilibiliDomains);
Logger.info('支持的推特域名:', Config.twitterDomains);