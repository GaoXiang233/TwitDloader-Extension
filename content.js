// ==================== 日志系统 ====================
const Logger = {
    prefix: '[TwitDloader-Content]',
    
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

// ==================== 全局变量 ====================
let parseButton;
let currentThemeColor = '#1DA1F2'; // 默认颜色

// ==================== 页面检测函数 ====================

/**
 * 检测当前页面是否为推特页面
 */
function isTwitterPage() {
    const result = window.location.hostname.includes('twitter.com') || window.location.hostname.includes('x.com');
    Logger.debug('检测推特页面:', result, 'hostname:', window.location.hostname);
    return result;
}

/**
 * 检测当前页面是否为 B 站页面
 */
function isBilibiliPage() {
    const result = window.location.hostname.includes('bilibili.com');
    Logger.debug('检测 B 站页面:', result, 'hostname:', window.location.hostname);
    return result;
}

/**
 * 检测是否为有效的扩展上下文
 */
function isExtensionContextValid() {
    try {
        if (!chrome.runtime || !chrome.runtime.id) {
            Logger.warn('扩展上下文无效');
            return false;
        }
        return true;
    } catch (error) {
        Logger.error('检查扩展上下文时出错:', error);
        return false;
    }
}

/**
 * 获取翻译文本
 * @param {string} key - 翻译键
 * @returns {Promise<string>} 翻译后的文本
 */
async function getTranslation(key) {
    Logger.debug('获取翻译，键:', key);
    
    try {
        return new Promise((resolve) => {
            if (!isExtensionContextValid()) {
                Logger.warn('扩展上下文无效，使用默认文本');
                return resolve('Parse Tweet');
            }

            chrome.runtime.sendMessage({
                action: "getTranslation",
                key: key
            }, response => {
                if (chrome.runtime.lastError) {
                    Logger.warn('运行时错误:', chrome.runtime.lastError);
                    return resolve('Parse Tweet');
                }
                
                if (response && response.translation) {
                    Logger.debug('翻译结果:', response.translation);
                    resolve(response.translation);
                } else {
                    Logger.warn('未找到翻译，键:', key);
                    resolve('Parse Tweet');
                }
            });
        });
    } catch (error) {
        Logger.error('获取翻译时出错:', error);
        return 'Parse Tweet';
    }
}

/**
 * 创建解析按钮
 */
async function createParseButton() {
    Logger.info('创建解析按钮');
    
    try {
        if (!(parseButton instanceof Node)) {
            parseButton = document.createElement('button');
            
            // 根据页面类型获取不同的翻译文本
            let translationKey = "pageParseButton";
            let action = "parseTwitter";
            
            if (isBilibiliPage()) {
                translationKey = "pageBilibiliButton";
                action = "parseBilibili";
                Logger.info('检测到 B 站页面，使用 B 站按钮配置');
            } else {
                Logger.info('检测到推特页面，使用推特按钮配置');
            }
            
            // 获取翻译文本
            const buttonText = await getTranslation(translationKey);
            Logger.debug('按钮文本:', buttonText);
            parseButton.textContent = buttonText;
            
            // 设置按钮样式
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
                z-index: 9999;
                position: relative;
            `;
            
            // 根据页面类型添加不同的点击事件处理
            const currentAction = action;
            parseButton.addEventListener('click', function() {
                Logger.info('解析按钮被点击，动作:', currentAction);
                
                if (!isExtensionContextValid()) {
                    Logger.error('扩展上下文无效，无法发送消息');
                    alert('扩展上下文无效，请刷新页面后重试');
                    return;
                }
                
                // 发送消息到背景脚本
                const currentUrl = window.location.href;
                Logger.debug('当前 URL:', currentUrl);
                
                chrome.runtime.sendMessage({action: currentAction, url: currentUrl}, function(response) {
                    if (chrome.runtime.lastError) {
                        Logger.error('发送消息时出错:', chrome.runtime.lastError);
                        alert('操作失败：' + chrome.runtime.lastError.message);
                    } else {
                        Logger.info('消息发送成功，响应:', response);
                        
                        if (response && response.success) {
                            Logger.debug('操作成功');
                        } else if (response && response.error) {
                            Logger.error('操作失败:', response.error);
                            alert('操作失败：' + (response.error.message || JSON.stringify(response.error)));
                        }
                    }
                });
            });
            
            Logger.info('解析按钮创建完成');
        }
    } catch (error) {
        Logger.error('创建解析按钮时出错:', error);
    }
}

/**
 * 在推特页面插入解析按钮
 */
function insertParseButton() {
    Logger.debug('尝试在推特页面插入解析按钮');
    
    try {
        const tweetContainer = document.querySelector('article[data-testid="tweet"]');
        if (tweetContainer) {
            Logger.debug('找到推文容器');
            
            const actionsContainer = tweetContainer.querySelector('div[role="group"]');
            if (actionsContainer && parseButton instanceof Node && !actionsContainer.contains(parseButton)) {
                Logger.debug('找到操作容器，插入按钮');
                actionsContainer.insertBefore(parseButton, actionsContainer.firstChild);
                Logger.info('解析按钮已插入到推特页面');
            }
        } else {
            Logger.debug('未找到推文容器');
        }
    } catch (error) {
        Logger.error('插入解析按钮时出错:', error);
    }
}

/**
 * 检测是否为 B 站视频页面
 * @returns {boolean} 是否为视频页面
 */
function isBilibiliVideoPage() {
    const pathname = window.location.pathname;
    const hostname = window.location.hostname;
    
    // 检测是否为普通视频页面
    if (pathname.includes('/video/')) {
        Logger.debug('检测到普通视频页面:', pathname);
        return true;
    }
    
    // 检测是否为短视频页面
    if (pathname.includes('/status/') && hostname.includes('t.bilibili.com')) {
        Logger.debug('检测到短视频页面:', pathname);
        return true;
    }
    
    // 检测是否为空间视频页面
    if (pathname.includes('/video/') && hostname.includes('space.bilibili.com')) {
        Logger.debug('检测到空间视频页面:', pathname);
        return true;
    }
    
    Logger.debug('不是视频页面:', pathname);
    return false;
}

/**
 * 在 B 站页面插入按钮
 */
function insertBilibiliButton() {
    Logger.debug('尝试在 B 站页面插入解析按钮');
    
    try {
        // 尝试在视频页面找到合适的位置插入按钮
        let targetContainer = null;
        
        // 尝试找到视频页面的操作区域（新版 B 站）
        const videoActions = document.querySelector('.video-actions');
        if (videoActions) {
            Logger.debug('找到视频操作区域（.video-actions）');
            targetContainer = videoActions;
        }
        
        // 尝试找到短视频页面的操作区域
        const dynamicActions = document.querySelector('.dynamic-op-btn');
        if (dynamicActions) {
            Logger.debug('找到动态操作区域（.dynamic-op-btn）');
            targetContainer = dynamicActions.parentElement;
        }
        
        // 尝试找到视频信息区域
        const videoInfo = document.querySelector('.video-info');
        if (videoInfo && !targetContainer) {
            Logger.debug('找到视频信息区域（.video-info）');
            targetContainer = videoInfo;
        }
        
        // 尝试找到视频工具栏
        const toolbar = document.querySelector('.toolbar');
        if (toolbar && !targetContainer) {
            Logger.debug('找到工具栏（.toolbar）');
            targetContainer = toolbar;
        }
        
        // 如果找不到特定区域，尝试在页面顶部插入
        if (!targetContainer) {
            Logger.debug('未找到特定区域，尝试在页面顶部插入');
            // 尝试找到页面主体
            const mainContent = document.querySelector('.main-content') || 
                              document.querySelector('.video-container') ||
                              document.querySelector('.container');
            
            if (mainContent) {
                Logger.debug('找到主要内容区域');
                targetContainer = mainContent;
            }
        }
        
        // 如果找到了目标容器，插入按钮
        if (targetContainer && parseButton instanceof Node && !targetContainer.contains(parseButton)) {
            Logger.debug('插入按钮到目标容器');
            targetContainer.insertBefore(parseButton, targetContainer.firstChild);
            Logger.info('解析按钮已插入到 B 站页面');
        } else if (!targetContainer) {
            Logger.warn('未找到合适的插入位置');
        }
    } catch (error) {
        Logger.error('插入 B 站按钮时出错:', error);
    }
}

/**
 * 切换解析按钮的显示/隐藏
 * @param {boolean} show - 是否显示按钮
 */
function toggleParseButton(show) {
    Logger.info('切换解析按钮显示:', show);
    
    try {
        if (!isExtensionContextValid()) {
            Logger.error('扩展上下文无效，无法切换按钮');
            return;
        }

        // 检测当前页面类型
        const isTwitterVideoPage = isTwitterPage() && window.location.pathname.includes('/status/');
        const isBilibiliVideoPageValue = isBilibiliPage() && isBilibiliVideoPage();
        
        Logger.debug('页面类型检测:', {
            isTwitterVideoPage: isTwitterVideoPage,
            isBilibiliVideoPage: isBilibiliVideoPageValue
        });

        if (show && (isTwitterVideoPage || isBilibiliVideoPageValue)) {
            Logger.info('需要显示解析按钮');
            
            if (!parseButton) {
                Logger.debug('按钮不存在，创建新按钮');
                createParseButton();
            }
            
            // 根据页面类型调用相应的插入函数
            if (isTwitterVideoPage) {
                Logger.debug('插入推特按钮');
                insertParseButton();
            } else if (isBilibiliVideoPageValue) {
                Logger.debug('插入 B 站按钮');
                insertBilibiliButton();
            }
        } else if (parseButton && parseButton.parentNode) {
            Logger.info('隐藏解析按钮');
            parseButton.parentNode.removeChild(parseButton);
        }
    } catch (error) {
        Logger.error('切换解析按钮时出错:', error);
    }
}

/**
 * 检测是否为推特页面
 * @deprecated 使用 isTwitterPage 代替
 */
function isTweetPage() {
    return window.location.pathname.includes('/status/');
}

/**
 * 更新按钮颜色
 * @param {string} color - 颜色值
 */
function updateButtonColor(color) {
    Logger.debug('更新按钮颜色:', color);
    
    currentThemeColor = color;
    if (parseButton) {
        parseButton.style.backgroundColor = color;
        Logger.info('按钮颜色已更新');
    }
}

// ==================== 消息监听器 ====================
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    Logger.debug('收到消息:', request.action);
    
    try {
        if (!isExtensionContextValid()) {
            Logger.error('扩展上下文无效，无法处理消息');
            return;
        }

        if (request.action === "togglePageButton") {
            Logger.info('处理 togglePageButton 消息，显示:', request.show);
            toggleParseButton(request.show);
        } else if (request.action === "updateThemeColor") {
            Logger.info('处理 updateThemeColor 消息，颜色:', request.color);
            updateButtonColor(request.color);
        } else {
            Logger.warn('未知的消息动作:', request.action);
        }
    } catch (error) {
        Logger.error('处理消息时出错:', error);
    }
});

// ==================== 初始化 ====================
Logger.info('Content script 初始化中...');
Logger.info('当前 URL:', window.location.href);
Logger.info('当前 hostname:', window.location.hostname);

// 初始化时检查设置
chrome.storage.sync.get(['showPageButton', 'themeColor'], function(data) {
    Logger.info('加载保存的设置:', data);
    
    const showPageButton = data.showPageButton !== false;
    currentThemeColor = data.themeColor || '#1DA1F2';
    
    Logger.debug('应用设置:', {
        showPageButton: showPageButton,
        themeColor: currentThemeColor
    });
    
    toggleParseButton(showPageButton);
});

// ==================== URL 变化监听 ====================
let lastUrl = location.href; 
Logger.debug('初始 URL:', lastUrl);

const observer = new MutationObserver(() => {
    const url = location.href;
    
    if (url !== lastUrl) {
        Logger.info('URL 变化:', lastUrl, '->', url);
        lastUrl = url;
        
        // 当 URL 变化时，重置按钮，以便在新页面上重新创建
        parseButton = null;
        Logger.debug('按钮已重置');
        
        chrome.storage.sync.get('showPageButton', function(data) {
            const showPageButton = data.showPageButton !== false;
            toggleParseButton(showPageButton);
        });
    } else {
        // 检测当前页面类型
        const isTwitterVideoPage = isTwitterPage() && window.location.pathname.includes('/status/');
        const isBilibiliVideoPageValue = isBilibiliPage() && isBilibiliVideoPage();
        
        if (isTwitterVideoPage) {
            insertParseButton();
        } else if (isBilibiliVideoPageValue) {
            insertBilibiliButton();
        }
    }
});

observer.observe(document, {subtree: true, childList: true});
Logger.debug('MutationObserver 已启动');

// ==================== 定期检查 ====================
// 定期检查并插入按钮（处理动态加载的内容）
setInterval(() => {
    // 检测当前页面类型
    const isTwitterVideoPage = isTwitterPage() && window.location.pathname.includes('/status/');
    const isBilibiliVideoPageValue = isBilibiliPage() && isBilibiliVideoPage();
    
    if (isTwitterVideoPage) {
        insertParseButton();
    } else if (isBilibiliVideoPageValue) {
        insertBilibiliButton();
    }
}, 1000);

// ==================== 语言变化监听 ====================
chrome.storage.onChanged.addListener(async function(changes, namespace) {
    Logger.debug('存储变化:', namespace, changes);
    
    if (namespace === 'sync' && changes.language) {
        Logger.info('语言设置变化:', changes.language.oldValue, '->', changes.language.newValue);
        
        // 当语言设置改变时，更新按钮文本
        if (parseButton instanceof Node) {
            // 根据页面类型获取不同的翻译文本
            let translationKey = "pageParseButton";
            if (isBilibiliPage()) {
                translationKey = "pageBilibiliButton";
            }
            
            Logger.debug('获取翻译，键:', translationKey);
            const buttonText = await getTranslation(translationKey);
            parseButton.textContent = buttonText;
            Logger.info('按钮文本已更新:', buttonText);
        }
    }
});

// ==================== 导出（用于调试） ====================
window.TwitDloaderContent = {
    Logger: Logger,
    isTwitterPage: isTwitterPage,
    isBilibiliPage: isBilibiliPage,
    isBilibiliVideoPage: isBilibiliVideoPage,
    getTranslation: getTranslation,
    createParseButton: createParseButton,
    toggleParseButton: toggleParseButton,
    updateButtonColor: updateButtonColor,
    getCurrentState: function() {
        return {
            url: window.location.href,
            hostname: window.location.hostname,
            isTwitterPage: isTwitterPage(),
            isBilibiliPage: isBilibiliPage(),
            isBilibiliVideoPage: isBilibiliVideoPage(),
            hasParseButton: !!parseButton,
            currentThemeColor: currentThemeColor,
            extensionContextValid: isExtensionContextValid()
        };
    }
};

Logger.info('Content script 初始化完成');
Logger.info('当前状态:', window.TwitDloaderContent.getCurrentState());