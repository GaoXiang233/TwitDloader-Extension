// ==================== 日志系统 ====================
const Logger = {
    prefix: '[TwitDloader-Popup]',
    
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

// ==================== 错误类型 ====================
const ErrorType = {
    INVALID_URL: 'INVALID_URL',
    API_ERROR: 'API_ERROR',
    NETWORK_ERROR: 'NETWORK_ERROR',
    PERMISSION_ERROR: 'PERMISSION_ERROR',
    UNKNOWN_ERROR: 'UNKNOWN_ERROR',
    RUNTIME_ERROR: 'RUNTIME_ERROR'
};

document.addEventListener('DOMContentLoaded', async function() {
    Logger.info('Popup 页面加载中...');
    
    // 初始化多语言支持
    try {
        await initializeI18n();
        Logger.info('多语言支持初始化完成');
    } catch (error) {
        Logger.error('多语言支持初始化失败:', error);
    }
    
    const parseButton = document.getElementById('parseButton');
    const parseBilibiliButton = document.getElementById('parseBilibiliButton');
    const pageButtonToggle = document.getElementById('pageButtonToggle');
    const settingsButton = document.getElementById('settingsButton');
    const statusMessage = document.getElementById('statusMessage');
    
    // 记录按钮引用
    Logger.debug('按钮元素获取完成:', {
        parseButton: !!parseButton,
        parseBilibiliButton: !!parseBilibiliButton,
        pageButtonToggle: !!pageButtonToggle,
        settingsButton: !!settingsButton,
        statusMessage: !!statusMessage
    });
    
    // 显示状态提示
    function showStatus(message, type = 'info', details = null) {
        Logger.info(`显示状态提示 [${type}]:`, message);
        
        if (details) {
            Logger.debug('状态详情:', details);
        }
        
        statusMessage.textContent = message;
        statusMessage.style.display = 'block';
        
        // 根据类型设置样式
        if (type === 'error') {
            statusMessage.style.backgroundColor = '#ffebee';
            statusMessage.style.color = '#c62828';
        } else if (type === 'success') {
            statusMessage.style.backgroundColor = '#e8f5e9';
            statusMessage.style.color = '#2e7d32';
        } else if (type === 'warning') {
            statusMessage.style.backgroundColor = '#fff3e0';
            statusMessage.style.color = '#ef6c00';
        } else {
            statusMessage.style.backgroundColor = '#e3f2fd';
            statusMessage.style.color = '#1565c0';
        }
        
        // 3秒后自动隐藏（错误信息显示更长时间）
        const hideDelay = type === 'error' ? 5000 : 3000;
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, hideDelay);
    }
    
    // 隐藏状态提示
    function hideStatus() {
        statusMessage.style.display = 'none';
    }
    
    // 格式化错误信息
    function formatErrorMessage(error) {
        if (!error) {
            return '未知错误';
        }
        
        if (typeof error === 'string') {
            return error;
        }
        
        if (error.message) {
            return error.message;
        }
        
        if (error.details && error.details.originalError) {
            return error.details.originalError;
        }
        
        return JSON.stringify(error);
    }
    
    // 检查扩展上下文是否有效
    function isExtensionContextValid() {
        try {
            if (!chrome.runtime || !chrome.runtime.id) {
                Logger.error('扩展上下文无效');
                return false;
            }
            return true;
        } catch (error) {
            Logger.error('检查扩展上下文时出错:', error);
            return false;
        }
    }
    
    // 加载保存的设置
    try {
        chrome.storage.sync.get(['showPageButton', 'themeColor'], function(data) {
            Logger.info('加载保存的设置:', data);
            
            pageButtonToggle.checked = data.showPageButton !== false;
            
            // 应用主题颜色
            const themeColor = data.themeColor || '#1DA1F2';
            Logger.debug('应用主题颜色:', themeColor);
            applyThemeColor(themeColor);
        });
    } catch (error) {
        Logger.error('加载设置失败:', error);
    }

    // 推特解析按钮点击事件
    parseButton.addEventListener('click', async function() {
        Logger.info('推特解析按钮被点击');
        
        // 检查扩展上下文
        if (!isExtensionContextValid()) {
            const errorMsg = '扩展上下文无效，请刷新页面后重试';
            Logger.error(errorMsg);
            showStatus(errorMsg, 'error');
            return;
        }
        
        try {
            const tabs = await new Promise((resolve, reject) => {
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve(tabs);
                    }
                });
            });
            
            const currentUrl = tabs[0].url;
            Logger.info('当前标签页 URL:', currentUrl);
            
            if (currentUrl.includes('twitter.com') || currentUrl.includes('x.com')) {
                Logger.info('检测到推特页面，开始解析');
                
                // 显示加载状态
                const loadingMessage = await getMessage('parsing');
                showStatus(loadingMessage, 'info');
                
                // 禁用按钮，防止重复点击
                parseButton.disabled = true;
                parseButton.style.opacity = '0.6';
                
                try {
                    // 发送消息到背景脚本
                    Logger.debug('发送 parseTwitter 消息到背景脚本');
                    
                    const response = await new Promise((resolve, reject) => {
                        chrome.runtime.sendMessage({action: "parseTwitter", url: currentUrl}, function(response) {
                            if (chrome.runtime.lastError) {
                                reject(chrome.runtime.lastError);
                            } else {
                                resolve(response);
                            }
                        });
                    });
                    
                    Logger.info('背景脚本响应:', response);
                    
                    // 检查响应
                    if (response && response.success) {
                        // 显示成功状态
                        const successMessage = await getMessage('parseSuccess');
                        showStatus(successMessage, 'success', response.data);
                        Logger.info('推特解析成功:', response.data);
                    } else if (response && response.error) {
                        // 显示错误状态
                        const errorMsg = formatErrorMessage(response.error);
                        showStatus(errorMsg, 'error', response.error);
                        Logger.error('推特解析失败:', response.error);
                    }
                } catch (error) {
                    // 显示错误状态
                    const errorMsg = formatErrorMessage(error);
                    showStatus(errorMsg, 'error', error);
                    Logger.error('发送消息时出错:', error);
                } finally {
                    // 恢复按钮状态
                    setTimeout(() => {
                        parseButton.disabled = false;
                        parseButton.style.opacity = '1';
                    }, 1000);
                }
            } else {
                const errorMessage = await getMessage('useOnTwitter');
                showStatus(errorMessage, 'warning');
                Logger.warn('当前页面不是推特页面');
            }
        } catch (error) {
            const errorMsg = formatErrorMessage(error);
            showStatus(errorMsg, 'error', error);
            Logger.error('推特解析过程中出错:', error);
        }
    });

    // B 站解析按钮点击事件
    parseBilibiliButton.addEventListener('click', async function() {
        Logger.info('B 站解析按钮被点击');
        
        // 检查扩展上下文
        if (!isExtensionContextValid()) {
            const errorMsg = '扩展上下文无效，请刷新页面后重试';
            Logger.error(errorMsg);
            showStatus(errorMsg, 'error');
            return;
        }
        
        try {
            const tabs = await new Promise((resolve, reject) => {
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve(tabs);
                    }
                });
            });
            
            const currentUrl = tabs[0].url;
            Logger.info('当前标签页 URL:', currentUrl);
            
            if (currentUrl.includes('bilibili.com')) {
                Logger.info('检测到 B 站页面，开始解析');
                
                // 显示加载状态
                const loadingMessage = await getMessage('parsing');
                showStatus(loadingMessage, 'info');
                
                // 禁用按钮，防止重复点击
                parseBilibiliButton.disabled = true;
                parseBilibiliButton.style.opacity = '0.6';
                
                try {
                    // 发送消息到背景脚本
                    Logger.debug('发送 parseBilibili 消息到背景脚本');
                    
                    const response = await new Promise((resolve, reject) => {
                        chrome.runtime.sendMessage({action: "parseBilibili", url: currentUrl}, function(response) {
                            if (chrome.runtime.lastError) {
                                reject(chrome.runtime.lastError);
                            } else {
                                resolve(response);
                            }
                        });
                    });
                    
                    Logger.info('背景脚本响应:', response);
                    
                    // 检查响应
                    if (response && response.success) {
                        // 显示成功状态
                        const successMessage = await getMessage('parseSuccess');
                        showStatus(successMessage, 'success', response.data);
                        Logger.info('B 站解析成功:', response.data);
                        
                        // 额外提示：如果使用的是默认 API，可能需要配置
                        if (response.data && response.data.url) {
                            const defaultApiUrl = 'https://twitdloader.toolooz.com/bilibili?url=';
                            if (response.data.url.includes(defaultApiUrl)) {
                                Logger.warn('⚠️ 警告：使用的是默认 B 站 API URL，可能需要配置有效的 API');
                                // 可以在这里显示一个警告提示
                            }
                        }
                    } else if (response && response.error) {
                        // 显示错误状态
                        const errorMsg = formatErrorMessage(response.error);
                        showStatus(errorMsg, 'error', response.error);
                        Logger.error('B 站解析失败:', response.error);
                    }
                } catch (error) {
                    // 显示错误状态
                    const errorMsg = formatErrorMessage(error);
                    showStatus(errorMsg, 'error', error);
                    Logger.error('发送消息时出错:', error);
                    
                    // 额外的错误处理
                    if (error.message && error.message.includes('404')) {
                        const customMsg = 'API 地址返回 404 错误，请检查 API 配置是否正确';
                        showStatus(customMsg, 'error');
                        Logger.error(customMsg);
                    }
                } finally {
                    // 恢复按钮状态
                    setTimeout(() => {
                        parseBilibiliButton.disabled = false;
                        parseBilibiliButton.style.opacity = '1';
                    }, 1000);
                }
            } else {
                const errorMessage = await getMessage('useOnBilibili');
                showStatus(errorMessage, 'warning');
                Logger.warn('当前页面不是 B 站页面');
            }
        } catch (error) {
            const errorMsg = formatErrorMessage(error);
            showStatus(errorMsg, 'error', error);
            Logger.error('B 站解析过程中出错:', error);
        }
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
        updateToggleColor(showPageButton);
    });

    settingsButton.addEventListener('click', function() {
        chrome.runtime.openOptionsPage();
    });

    function applyThemeColor(color) {
        document.querySelectorAll('button, .switch input:checked + .slider, a').forEach(el => {
            if (el.tagName === 'BUTTON' && !el.classList.contains('settings-button')) {
                el.style.backgroundColor = color;
            } else if (el.classList.contains('slider')) {
                el.style.backgroundColor = pageButtonToggle.checked ? color : '#ccc'; // 设置关闭时的颜色
            } else if (el.tagName === 'A') {
                el.style.color = color;
            }
        });
        settingsButton.style.color = color;
    }

    function updateToggleColor(isChecked) {
        const slider = document.querySelector('.slider');
        slider.style.backgroundColor = isChecked ? currentThemeColor : '#ccc'; // 区分开关颜色
    }
});