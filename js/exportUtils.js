const ExportUtils = {
    generateFileName: function(article, extension) {
        let fileName = '';
        
        if (article.title) {
            fileName = article.title
                .replace(/[<>:"/\\|?*]/g, '')
                .replace(/\s+/g, '_')
                .substring(0, 100);
        }
        
        if (!fileName) {
            fileName = 'article_' + new Date().toISOString().slice(0, 10);
        }
        
        return fileName + '.' + extension;
    },

    formatForTxt: function(article, options = {}) {
        const config = {
            includeTitle: true,
            includeAuthor: true,
            includeDate: true,
            includeSource: true,
            includeWordCount: true,
            lineLength: 80,
            ...options
        };

        let txt = '';
        
        if (config.includeTitle && article.title) {
            txt += article.title + '\n';
            txt += '='.repeat(Math.min(article.title.length, 80)) + '\n\n';
        }
        
        if (config.includeAuthor && article.author) {
            txt += '作者：' + article.author + '\n';
        }
        
        if (config.includeDate && article.publishDate) {
            txt += '发布时间：' + article.publishDate + '\n';
        }
        
        if (config.includeSource && article.sourceUrl) {
            txt += '来源：' + article.sourceUrl + '\n';
        }
        
        if (config.includeWordCount && article.wordCount) {
            txt += '字数：' + article.wordCount + '\n';
        }
        
        if (config.includeAuthor || config.includeDate || config.includeSource || config.includeWordCount) {
            txt += '\n' + '-'.repeat(80) + '\n\n';
        }
        
        const paragraphs = article.content.split('\n\n');
        paragraphs.forEach(para => {
            const lines = this.wrapText(para, config.lineLength);
            lines.forEach(line => {
                txt += line + '\n';
            });
            txt += '\n';
        });
        
        return txt;
    },

    wrapText: function(text, maxLength) {
        if (!text || text.length === 0) {
            return [''];
        }
        
        const lines = [];
        let currentLine = '';
        
        const isChinese = this.hasChineseCharacters(text);
        
        if (isChinese) {
            for (let i = 0; i < text.length; i += maxLength) {
                lines.push(text.substring(i, i + maxLength));
            }
        } else {
            const words = text.split(/\s+/);
            words.forEach(word => {
                if (currentLine.length + word.length + 1 <= maxLength) {
                    if (currentLine) {
                        currentLine += ' ' + word;
                    } else {
                        currentLine = word;
                    }
                } else {
                    if (currentLine) {
                        lines.push(currentLine);
                    }
                    if (word.length > maxLength) {
                        for (let i = 0; i < word.length; i += maxLength) {
                            lines.push(word.substring(i, i + maxLength));
                        }
                    } else {
                        currentLine = word;
                    }
                }
            });
            
            if (currentLine) {
                lines.push(currentLine);
            }
        }
        
        return lines;
    },

    hasChineseCharacters: function(text) {
        return /[\u4e00-\u9fa5]/.test(text);
    },

    exportAsTxt: function(article, options = {}) {
        const txtContent = this.formatForTxt(article, options);
        const fileName = this.generateFileName(article, 'txt');
        
        const blob = new Blob(['\ufeff' + txtContent], { 
            type: 'text/plain;charset=utf-8' 
        });
        
        return this.downloadBlob(blob, fileName);
    },

    formatForHtml: function(article, options = {}) {
        const config = {
            includeTitle: true,
            includeAuthor: true,
            includeDate: true,
            includeSource: true,
            includeWordCount: true,
            customStyles: true,
            ...options
        };

        let html = '<!DOCTYPE html>\n';
        html += '<html lang="zh-CN">\n';
        html += '<head>\n';
        html += '<meta charset="UTF-8">\n';
        html += '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n';
        html += '<title>' + (article.title || 'Article') + '</title>\n';
        
        if (config.customStyles) {
            html += '<style>\n';
            html += '  body { \n';
            html += '    font-family: "Microsoft YaHei", "SimHei", "SimSun", sans-serif;\n';
            html += '    max-width: 800px;\n';
            html += '    margin: 0 auto;\n';
            html += '    padding: 40px 20px;\n';
            html += '    line-height: 1.8;\n';
            html += '    color: #333;\n';
            html += '    background-color: #fff;\n';
            html += '  }\n';
            html += '  h1 { \n';
            html += '    font-size: 28px;\n';
            html += '    color: #2c3e50;\n';
            html += '    margin-bottom: 20px;\n';
            html += '    padding-bottom: 15px;\n';
            html += '    border-bottom: 2px solid #3498db;\n';
            html += '  }\n';
            html += '  .meta { \n';
            html += '    color: #666;\n';
            html += '    font-size: 14px;\n';
            html += '    margin-bottom: 30px;\n';
            html += '    padding: 15px;\n';
            html += '    background-color: #f8f9fa;\n';
            html += '    border-radius: 5px;\n';
            html += '  }\n';
            html += '  .meta p { margin: 5px 0; }\n';
            html += '  .content { font-size: 16px; }\n';
            html += '  .content p { \n';
            html += '    margin-bottom: 16px;\n';
            html += '    text-align: justify;\n';
            html += '    text-indent: 2em;\n';
            html += '  }\n';
            html += '</style>\n';
        }
        
        html += '</head>\n';
        html += '<body>\n';
        
        if (config.includeTitle && article.title) {
            html += '<h1>' + this.escapeHtml(article.title) + '</h1>\n';
        }
        
        const hasMeta = (config.includeAuthor && article.author) ||
                         (config.includeDate && article.publishDate) ||
                         (config.includeSource && article.sourceUrl) ||
                         (config.includeWordCount && article.wordCount);
        
        if (hasMeta) {
            html += '<div class="meta">\n';
            if (config.includeAuthor && article.author) {
                html += '  <p><strong>作者：</strong>' + this.escapeHtml(article.author) + '</p>\n';
            }
            if (config.includeDate && article.publishDate) {
                html += '  <p><strong>发布时间：</strong>' + this.escapeHtml(article.publishDate) + '</p>\n';
            }
            if (config.includeSource && article.sourceUrl) {
                html += '  <p><strong>来源：</strong><a href="' + this.escapeHtml(article.sourceUrl) + '" target="_blank">' + this.escapeHtml(article.sourceUrl) + '</a></p>\n';
            }
            if (config.includeWordCount && article.wordCount) {
                html += '  <p><strong>字数：</strong>' + article.wordCount + '</p>\n';
            }
            html += '</div>\n';
        }
        
        if (article.content) {
            html += '<div class="content">\n';
            const paragraphs = article.content.split('\n\n');
            paragraphs.forEach(para => {
                if (para.trim()) {
                    html += '  <p>' + this.escapeHtml(para) + '</p>\n';
                }
            });
            html += '</div>\n';
        }
        
        html += '</body>\n';
        html += '</html>';
        
        return html;
    },

    escapeHtml: function(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    exportAsHtml: function(article, options = {}) {
        const htmlContent = this.formatForHtml(article, options);
        const fileName = this.generateFileName(article, 'html');
        
        const blob = new Blob([htmlContent], { 
            type: 'text/html;charset=utf-8' 
        });
        
        return this.downloadBlob(blob, fileName);
    },

    exportAsPdfViaPrint: function(article, options = {}) {
        return new Promise((resolve, reject) => {
            try {
                const htmlContent = this.formatForHtml(article, {
                    ...options,
                    customStyles: true
                });
                
                const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                
                const newWindow = window.open(url, '_blank');
                
                if (newWindow) {
                    newWindow.onload = function() {
                        setTimeout(() => {
                            newWindow.print();
                            URL.revokeObjectURL(url);
                            resolve({ success: true, method: 'print' });
                        }, 500);
                    };
                } else {
                    reject(new Error('无法打开新窗口进行打印，请检查浏览器弹出窗口设置'));
                }
            } catch (error) {
                reject(error);
            }
        });
    },

    downloadBlob: function(blob, fileName) {
        return new Promise((resolve, reject) => {
            try {
                if (typeof chrome !== 'undefined' && chrome.downloads) {
                    const reader = new FileReader();
                    reader.onload = function() {
                        chrome.downloads.download({
                            url: reader.result,
                            filename: fileName,
                            saveAs: true
                        }, function(downloadId) {
                            if (chrome.runtime.lastError) {
                                reject(chrome.runtime.lastError);
                            } else {
                                resolve({ success: true, downloadId: downloadId });
                            }
                        });
                    };
                    reader.readAsDataURL(blob);
                } else {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = fileName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    resolve({ success: true });
                }
            } catch (error) {
                reject(error);
            }
        });
    },

    quickSave: function(article, format = 'txt', options = {}) {
        switch (format.toLowerCase()) {
            case 'txt':
            case 'text':
                return this.exportAsTxt(article, options);
            case 'html':
                return this.exportAsHtml(article, options);
            case 'pdf':
                return this.exportAsPdfViaPrint(article, options);
            default:
                return this.exportAsTxt(article, options);
        }
    },

    batchExport: function(articles, format = 'txt', options = {}) {
        return Promise.all(
            articles.map(article => this.quickSave(article, format, options))
        );
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExportUtils;
}