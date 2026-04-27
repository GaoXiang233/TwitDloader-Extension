document.addEventListener('DOMContentLoaded', async function() {
    // 初始化多语言支持
    await initializeI18n();
    
    const parseButton = document.getElementById('parseButton');
    const parseBilibiliButton = document.getElementById('parseBilibiliButton');
    const pageButtonToggle = document.getElementById('pageButtonToggle');
    const settingsButton = document.getElementById('settingsButton');
    const statusMessage = document.getElementById('statusMessage');
    
    // 显示状态提示
    function showStatus(message, type = 'info') {
        statusMessage.textContent = message;
        statusMessage.style.display = 'block';
        
        // 根据类型设置样式
        if (type === 'error') {
            statusMessage.style.backgroundColor = '#ffebee';
            statusMessage.style.color = '#c62828';
        } else if (type === 'success') {
            statusMessage.style.backgroundColor = '#e8f5e9';
            statusMessage.style.color = '#2e7d32';
        } else {
            statusMessage.style.backgroundColor = '#e3f2fd';
            statusMessage.style.color = '#1565c0';
        }
        
        // 3秒后自动隐藏
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 3000);
    }
    
    // 隐藏状态提示
    function hideStatus() {
        statusMessage.style.display = 'none';
    }
    
    // 加载保存的设置
    chrome.storage.sync.get(['showPageButton', 'themeColor'], function(data) {
        pageButtonToggle.checked = data.showPageButton !== false;
        
        // 应用主题颜色
        const themeColor = data.themeColor || '#1DA1F2';
        applyThemeColor(themeColor);
    });

    parseButton.addEventListener('click', async function() {
        chrome.tabs.query({active: true, currentWindow: true}, async function(tabs) {
            const currentUrl = tabs[0].url;
            if (currentUrl.includes('twitter.com') || currentUrl.includes('x.com')) {
                // 显示加载状态
                const loadingMessage = await getMessage('parsing');
                showStatus(loadingMessage, 'info');
                
                // 禁用按钮，防止重复点击
                parseButton.disabled = true;
                parseButton.style.opacity = '0.6';
                
                try {
                    chrome.runtime.sendMessage({action: "parseTwitter", url: currentUrl});
                    // 显示成功状态
                    const successMessage = await getMessage('parseSuccess');
                    showStatus(successMessage, 'success');
                } catch (error) {
                    // 显示错误状态
                    const errorMessage = await getMessage('parseError');
                    showStatus(errorMessage, 'error');
                } finally {
                    // 恢复按钮状态
                    setTimeout(() => {
                        parseButton.disabled = false;
                        parseButton.style.opacity = '1';
                    }, 1000);
                }
            } else {
                const errorMessage = await getMessage('useOnTwitter');
                showStatus(errorMessage, 'error');
            }
        });
    });

    parseBilibiliButton.addEventListener('click', async function() {
        chrome.tabs.query({active: true, currentWindow: true}, async function(tabs) {
            const currentUrl = tabs[0].url;
            if (currentUrl.includes('bilibili.com')) {
                // 显示加载状态
                const loadingMessage = await getMessage('parsing');
                showStatus(loadingMessage, 'info');
                
                // 禁用按钮，防止重复点击
                parseBilibiliButton.disabled = true;
                parseBilibiliButton.style.opacity = '0.6';
                
                try {
                    chrome.runtime.sendMessage({action: "parseBilibili", url: currentUrl});
                    // 显示成功状态
                    const successMessage = await getMessage('parseSuccess');
                    showStatus(successMessage, 'success');
                } catch (error) {
                    // 显示错误状态
                    const errorMessage = await getMessage('parseError');
                    showStatus(errorMessage, 'error');
                } finally {
                    // 恢复按钮状态
                    setTimeout(() => {
                        parseBilibiliButton.disabled = false;
                        parseBilibiliButton.style.opacity = '1';
                    }, 1000);
                }
            } else {
                const errorMessage = await getMessage('useOnBilibili');
                showStatus(errorMessage, 'error');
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