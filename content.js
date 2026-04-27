let parseButton;
let currentThemeColor = '#1DA1F2'; // 默认颜色

// 检测当前页面类型
function isTwitterPage() {
    return window.location.hostname.includes('twitter.com') || window.location.hostname.includes('x.com');
}

function isBilibiliPage() {
    return window.location.hostname.includes('bilibili.com');
}

async function getTranslation(key) {
    try {
        return new Promise((resolve) => {
            if (!chrome.runtime?.id) {
                // 扩展上下文无效时返回默认值
                console.warn('Extension context invalid, using default text');
                return resolve('Parse Tweet');
            }

            chrome.runtime.sendMessage({
                action: "getTranslation",
                key: key
            }, response => {
                if (chrome.runtime.lastError) {
                    console.warn('Runtime error:', chrome.runtime.lastError);
                    return resolve('Parse Tweet');
                }
                if (response && response.translation) {
                    resolve(response.translation);
                } else {
                    console.warn('Translation not found for key:', key);
                    resolve('Parse Tweet');
                }
            });
        });
    } catch (error) {
        console.warn('Error getting translation:', error);
        return 'Parse Tweet';
    }
}

async function createParseButton() {
    try {
        if (!(parseButton instanceof Node)) {
            parseButton = document.createElement('button');
            
            // 根据页面类型获取不同的翻译文本
            let translationKey = "pageParseButton";
            let action = "parseTwitter";
            
            if (isBilibiliPage()) {
                translationKey = "pageBilibiliButton";
                action = "parseBilibili";
            }
            
            // 获取翻译文本
            const buttonText = await getTranslation(translationKey);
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
            
            // 根据页面类型添加不同的点击事件处理
            const currentAction = action;
            parseButton.addEventListener('click', function() {
                if (!chrome.runtime?.id) {
                    console.warn('Extension context invalid');
                    return;
                }
                chrome.runtime.sendMessage({action: currentAction, url: window.location.href});
            });
        }
    } catch (error) {
        console.warn('Error creating parse button:', error);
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
        console.warn('Error inserting parse button:', error);
    }
}

// 检测是否为 B 站视频页面
function isBilibiliVideoPage() {
    // 检测是否为普通视频页面
    if (window.location.pathname.includes('/video/')) {
        return true;
    }
    // 检测是否为短视频页面
    if (window.location.pathname.includes('/status/') && window.location.hostname.includes('t.bilibili.com')) {
        return true;
    }
    return false;
}

// 在 B 站页面插入按钮
function insertBilibiliButton() {
    try {
        // 尝试在视频页面找到合适的位置插入按钮
        // 1. 普通视频页面：找到视频操作区域
        let targetContainer = null;
        
        // 尝试找到视频页面的操作区域
        const videoActions = document.querySelector('.video-actions');
        if (videoActions) {
            targetContainer = videoActions;
        }
        
        // 尝试找到短视频页面的操作区域
        const dynamicActions = document.querySelector('.dynamic-op-btn');
        if (dynamicActions) {
            targetContainer = dynamicActions.parentElement;
        }
        
        // 如果找不到特定区域，尝试在页面顶部或其他位置插入
        if (!targetContainer) {
            // 尝试找到视频信息区域
            const videoInfo = document.querySelector('.video-info');
            if (videoInfo) {
                targetContainer = videoInfo;
            }
        }
        
        // 如果找到了目标容器，插入按钮
        if (targetContainer && parseButton instanceof Node && !targetContainer.contains(parseButton)) {
            targetContainer.insertBefore(parseButton, targetContainer.firstChild);
        }
    } catch (error) {
        console.warn('Error inserting bilibili button:', error);
    }
}

function toggleParseButton(show) {
    try {
        if (!chrome.runtime?.id) {
            console.warn('Extension context invalid');
            return;
        }

        // 检测当前页面类型
        const isTwitterVideoPage = isTwitterPage() && window.location.pathname.includes('/status/');
        const isBilibiliVideoPageValue = isBilibiliPage() && isBilibiliVideoPage();

        if (show && (isTwitterVideoPage || isBilibiliVideoPageValue)) {
            if (!parseButton) {
                createParseButton();
            }
            
            // 根据页面类型调用相应的插入函数
            if (isTwitterVideoPage) {
                insertParseButton();
            } else if (isBilibiliVideoPageValue) {
                insertBilibiliButton();
            }
        } else if (parseButton && parseButton.parentNode) {
            parseButton.parentNode.removeChild(parseButton);
        }
    } catch (error) {
        console.warn('Error toggling parse button:', error);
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

// 添加错误处理的消息监听器
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    try {
        if (!chrome.runtime?.id) {
            console.warn('Extension context invalid');
            return;
        }

        if (request.action === "togglePageButton") {
            toggleParseButton(request.show);
        } else if (request.action === "updateThemeColor") {
            updateButtonColor(request.color);
        }
    } catch (error) {
        console.warn('Error handling message:', error);
    }
});

// 始化时检查设置
chrome.storage.sync.get(['showPageButton', 'themeColor'], function(data) {
    const showPageButton = data.showPageButton !== false;
    currentThemeColor = data.themeColor || '#1DA1F2';
    toggleParseButton(showPageButton);
});

// 监听URL变化和DOM变化
let lastUrl = location.href; 
const observer = new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
        lastUrl = url;
        // 当URL变化时，重置按钮，以便在新页面上重新创建
        parseButton = null;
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

// 定期检查并插入按钮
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

// 监听语言变化
chrome.storage.onChanged.addListener(async function(changes, namespace) {
    if (namespace === 'sync' && changes.language) {
        // 当语言设置改变时，更新按钮文本
        if (parseButton instanceof Node) {
            // 根据页面类型获取不同的翻译文本
            let translationKey = "pageParseButton";
            if (isBilibiliPage()) {
                translationKey = "pageBilibiliButton";
            }
            const buttonText = await getTranslation(translationKey);
            parseButton.textContent = buttonText;
        }
    }
});