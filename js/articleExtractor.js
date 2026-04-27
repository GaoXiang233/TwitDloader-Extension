if (typeof ArticleExtractor === 'undefined') {
var ArticleExtractor = {
    adSelectors: [
        '.ad',
        '.ads',
        '.advertisement',
        '.banner-ad',
        '.sidebar-ad',
        '.google-ad',
        '.ad-slot',
        '[id*="ad"]',
        '[class*="ad-"]',
        '[class*="-ad"]',
        '.advertising',
        '.commercial',
        '.sponsored',
        '.promo',
        '.promotion',
        'iframe[src*="ads"]',
        'iframe[src*="advert"]',
        '.ad-container',
        '.ad-wrapper',
        '.banner',
        '.top-banner',
        '.bottom-banner',
        '.side-banner'
    ],

    navigationSelectors: [
        'nav',
        '.nav',
        '.navbar',
        '.navigation',
        '.menu',
        '.header',
        '#header',
        '.top-nav',
        '.main-nav',
        '[role="navigation"]'
    ],

    footerSelectors: [
        'footer',
        '.footer',
        '#footer',
        '.site-footer',
        '.page-footer',
        '.bottom-nav'
    ],

    sidebarSelectors: [
        '.sidebar',
        '#sidebar',
        '.aside',
        'aside',
        '.widget',
        '.widget-area',
        '.related-posts',
        '.popular-posts',
        '.recent-posts'
    ],

    commentSelectors: [
        '.comments',
        '#comments',
        '.comment-list',
        '.discussion',
        '#disqus_thread',
        '[class*="comment"]'
    ],

    socialSelectors: [
        '.social-share',
        '.social-buttons',
        '.share-buttons',
        '[class*="share-"]',
        '[class*="-share"]'
    ],

    extractArticle: function(options = {}) {
        const config = {
            removeAds: true,
            removeNavigation: true,
            removeFooter: true,
            removeSidebar: true,
            removeComments: true,
            removeSocial: true,
            optimizeParagraphs: true,
            mergeShortParagraphs: true,
            ...options
        };

        const article = this.findMainArticle();
        
        if (!article) {
            return null;
        }

        const clonedArticle = article.cloneNode(true);
        
        if (config.removeAds) this.removeElements(clonedArticle, this.adSelectors);
        if (config.removeNavigation) this.removeElements(clonedArticle, this.navigationSelectors);
        if (config.removeFooter) this.removeElements(clonedArticle, this.footerSelectors);
        if (config.removeSidebar) this.removeElements(clonedArticle, this.sidebarSelectors);
        if (config.removeComments) this.removeElements(clonedArticle, this.commentSelectors);
        if (config.removeSocial) this.removeElements(clonedArticle, this.socialSelectors);

        this.cleanEmptyElements(clonedArticle);
        
        let content = this.extractContent(clonedArticle);
        
        if (config.optimizeParagraphs) {
            content = this.optimizeParagraphs(content, config.mergeShortParagraphs);
        }

        const title = this.extractTitle();
        const author = this.extractAuthor();
        const publishDate = this.extractPublishDate();
        const sourceUrl = window.location.href;

        return {
            title: title,
            author: author,
            publishDate: publishDate,
            sourceUrl: sourceUrl,
            content: content,
            rawHtml: clonedArticle.innerHTML,
            wordCount: this.countWords(content),
            extractedAt: new Date().toISOString()
        };
    },

    findMainArticle: function() {
        const articleSelectors = [
            'article',
            '.article',
            '#article',
            '.post',
            '#post',
            '.entry-content',
            '.post-content',
            '.article-content',
            '#article-content',
            '.content',
            '#content',
            'main',
            '.main-content',
            '.single-content'
        ];

        for (const selector of articleSelectors) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
                const bestElement = this.findBestContentElement(elements);
                if (bestElement) {
                    return bestElement;
                }
            }
        }

        return this.findByDensity();
    },

    findBestContentElement: function(elements) {
        let bestElement = null;
        let bestScore = 0;

        elements.forEach(element => {
            const score = this.scoreContentElement(element);
            if (score > bestScore) {
                bestScore = score;
                bestElement = element;
            }
        });

        return bestElement;
    },

    scoreContentElement: function(element) {
        let score = 0;
        
        const textLength = element.textContent.trim().length;
        const linkDensity = this.calculateLinkDensity(element);
        const paragraphCount = element.querySelectorAll('p').length;
        const headingCount = element.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
        
        score += textLength * 0.5;
        score += paragraphCount * 50;
        score += headingCount * 30;
        score -= linkDensity * 100;
        
        if (textLength > 500) score += 100;
        if (paragraphCount > 3) score += 50;
        
        return Math.max(0, score);
    },

    calculateLinkDensity: function(element) {
        const links = element.querySelectorAll('a');
        let linkTextLength = 0;
        
        links.forEach(link => {
            linkTextLength += link.textContent.trim().length;
        });
        
        const totalTextLength = element.textContent.trim().length;
        
        if (totalTextLength === 0) return 0;
        
        return linkTextLength / totalTextLength;
    },

    findByDensity: function() {
        const candidates = [];
        
        document.querySelectorAll('div, section, article, main').forEach(element => {
            const paragraphs = element.querySelectorAll('p');
            if (paragraphs.length >= 2) {
                const score = this.scoreContentElement(element);
                if (score > 50) {
                    candidates.push({ element, score });
                }
            }
        });
        
        if (candidates.length === 0) {
            return document.body;
        }
        
        candidates.sort((a, b) => b.score - a.score);
        return candidates[0].element;
    },

    removeElements: function(parent, selectors) {
        selectors.forEach(selector => {
            const elements = parent.querySelectorAll(selector);
            elements.forEach(element => {
                if (element.parentNode) {
                    element.parentNode.removeChild(element);
                }
            });
        });
    },

    cleanEmptyElements: function(element) {
        const allElements = element.querySelectorAll('*');
        
        allElements.forEach(el => {
            if (el.textContent.trim() === '' && !['br', 'hr', 'img'].includes(el.tagName.toLowerCase())) {
                if (el.parentNode) {
                    el.parentNode.removeChild(el);
                }
            }
        });
    },

    extractContent: function(element) {
        let content = '';
        
        const processNode = (node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent.replace(/\s+/g, ' ').trim();
                if (text) {
                    content += text + ' ';
                }
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const tag = node.tagName.toLowerCase();
                
                if (['br', 'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li'].includes(tag)) {
                    if (content && !content.endsWith('\n')) {
                        content += '\n';
                    }
                }
                
                if (['script', 'style', 'noscript', 'svg', 'canvas'].includes(tag)) {
                    return;
                }
                
                node.childNodes.forEach(child => processNode(child));
                
                if (['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li'].includes(tag)) {
                    if (content && !content.endsWith('\n')) {
                        content += '\n';
                    }
                }
            }
        };
        
        processNode(element);
        
        return content.trim();
    },

    optimizeParagraphs: function(content, mergeShort = true) {
        let paragraphs = content.split(/\n{2,}|\n\s*\n/).filter(p => p.trim());
        
        paragraphs = paragraphs.map(para => {
            return para.replace(/\s+/g, ' ').trim();
        }).filter(para => para.length > 0);
        
        if (mergeShort) {
            const merged = [];
            let current = '';
            
            paragraphs.forEach(para => {
                if (para.length < 50 && current.length < 200) {
                    if (current) {
                        current += ' ' + para;
                    } else {
                        current = para;
                    }
                } else {
                    if (current) {
                        merged.push(current);
                        current = '';
                    }
                    merged.push(para);
                }
            });
            
            if (current) {
                merged.push(current);
            }
            
            paragraphs = merged;
        }
        
        paragraphs = paragraphs.map(para => {
            para = para.replace(/([，。！？；：])\s+/g, '$1');
            para = para.replace(/\s+([，。！？；：])/g, '$1');
            return para;
        });
        
        return paragraphs.join('\n\n');
    },

    extractTitle: function() {
        const titleSelectors = [
            'h1.article-title',
            'h1.entry-title',
            'h1.post-title',
            '.article-title',
            '.entry-title',
            '.post-title',
            '#article-title',
            'article h1',
            'header h1',
            'h1'
        ];

        for (const selector of titleSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                const text = element.textContent.trim();
                if (text && text.length > 0) {
                    return text;
                }
            }
        }

        const metaTitle = document.querySelector('meta[property="og:title"]');
        if (metaTitle) {
            return metaTitle.getAttribute('content');
        }

        return document.title.replace(/\s*[-|].*$/, '').trim();
    },

    extractAuthor: function() {
        const authorSelectors = [
            '.author-name',
            '.entry-author',
            '.post-author',
            '[rel="author"]',
            '.byline',
            '.author'
        ];

        for (const selector of authorSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                const text = element.textContent.trim();
                if (text) {
                    return text.replace(/^\s*by\s*/i, '');
                }
            }
        }

        const metaAuthor = document.querySelector('meta[name="author"]');
        if (metaAuthor) {
            return metaAuthor.getAttribute('content');
        }

        return null;
    },

    extractPublishDate: function() {
        const dateSelectors = [
            '.published',
            '.updated',
            '.publish-date',
            '.post-date',
            '[property="article:published_time"]',
            'time[datetime]'
        ];

        for (const selector of dateSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                let date = null;
                
                if (element.hasAttribute('datetime')) {
                    date = element.getAttribute('datetime');
                } else if (element.hasAttribute('content')) {
                    date = element.getAttribute('content');
                } else {
                    date = element.textContent.trim();
                }
                
                if (date) {
                    return date;
                }
            }
        }

        const metaDate = document.querySelector('meta[property="article:published_time"]');
        if (metaDate) {
            return metaDate.getAttribute('content');
        }

        return null;
    },

    countWords: function(text) {
        const chineseChars = text.match(/[\u4e00-\u9fa5]/g) || [];
        const englishWords = text.match(/[a-zA-Z]+/g) || [];
        
        return chineseChars.length + englishWords.length;
    },

    deduplicateContent: function(content) {
        const paragraphs = content.split('\n\n');
        const seen = new Set();
        const unique = [];

        paragraphs.forEach(para => {
            const normalized = para.toLowerCase().replace(/\s+/g, '');
            if (!seen.has(normalized)) {
                seen.add(normalized);
                unique.push(para);
            }
        });

        return unique.join('\n\n');
    },

    isTwitterPage: function() {
        const url = window.location.href;
        return url.includes('twitter.com') || url.includes('x.com');
    },

    isArticlePage: function() {
        if (this.isTwitterPage()) {
            return false;
        }

        const url = window.location.href;
        
        const articlePatterns = [
            /\/article\//,
            /\/post\//,
            /\/news\//,
            /\/story\//,
            /\/blog\//,
            /-\d+\.html$/,
            /\d{4}\/\d{2}\/\d{2}/,
            /\?id=\d+/,
            /\/p\//
        ];

        for (const pattern of articlePatterns) {
            if (pattern.test(url)) {
                return true;
            }
        }

        const h1Count = document.querySelectorAll('h1').length;
        const pCount = document.querySelectorAll('p').length;
        
        if (h1Count === 1 && pCount >= 5) {
            return true;
        }

        return false;
    }
};

}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ArticleExtractor;
}