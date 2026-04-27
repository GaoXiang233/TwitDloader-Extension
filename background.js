function encodeBase64(str) {
    try {
        return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function(match, p1) {
            return String.fromCharCode('0x' + p1);
        }));
    } catch (e) {
        console.error('encodeBase64 error:', e);
        return '';
    }
}

function decodeBase64(str) {
    try {
        return decodeURIComponent(Array.prototype.map.call(atob(str), function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
    } catch (e) {
        console.error('decodeBase64 error:', e);
        return '';
    }
}

const translations = {
    'zh-CN': {
        pageParseButton: '解析推文',
        extractArticle: '提取文章',
        exportTxt: '导出TXT',
        exportPdf: '导出PDF',
        previewArticle: '预览文章',
        quickSave: '快速保存',
        articleExtracted: '文章提取成功',
        exportSuccess: '导出成功',
        extractFailed: '文章提取失败',
        exportFailed: '导出失败',
        articleSettings: '文章设置',
        includeTitle: '包含标题',
        includeAuthor: '包含作者',
        includeDate: '包含发布时间',
        includeSource: '包含来源',
        includeWordCount: '包含字数',
        deduplicateContent: '内容去重',
        optimizeParagraphs: '段落优化',
        removeAds: '移除广告',
        removeNavigation: '移除导航栏',
        removeFooter: '移除页脚',
        removeSidebar: '移除侧边栏',
        removeComments: '移除评论区',
        showArticleButton: '显示文章提取按钮'
    },
    'zh-TW': {
        pageParseButton: '解析推文',
        extractArticle: '提取文章',
        exportTxt: '匯出TXT',
        exportPdf: '匯出PDF',
        previewArticle: '預覽文章',
        quickSave: '快速儲存',
        articleExtracted: '文章提取成功',
        exportSuccess: '匯出成功',
        extractFailed: '文章提取失敗',
        exportFailed: '匯出失敗',
        articleSettings: '文章設置',
        includeTitle: '包含標題',
        includeAuthor: '包含作者',
        includeDate: '包含發佈時間',
        includeSource: '包含來源',
        includeWordCount: '包含字數',
        deduplicateContent: '內容去重',
        optimizeParagraphs: '段落優化',
        removeAds: '移除廣告',
        removeNavigation: '移除導航欄',
        removeFooter: '移除頁尾',
        removeSidebar: '移除側邊欄',
        removeComments: '移除評論區',
        showArticleButton: '顯示文章提取按鈕'
    },
    'en': {
        pageParseButton: 'Parse Tweet',
        extractArticle: 'Extract Article',
        exportTxt: 'Export TXT',
        exportPdf: 'Export PDF',
        previewArticle: 'Preview Article',
        quickSave: 'Quick Save',
        articleExtracted: 'Article extracted successfully',
        exportSuccess: 'Export successful',
        extractFailed: 'Failed to extract article',
        exportFailed: 'Export failed',
        articleSettings: 'Article Settings',
        includeTitle: 'Include Title',
        includeAuthor: 'Include Author',
        includeDate: 'Include Publish Date',
        includeSource: 'Include Source',
        includeWordCount: 'Include Word Count',
        deduplicateContent: 'Deduplicate Content',
        optimizeParagraphs: 'Optimize Paragraphs',
        removeAds: 'Remove Ads',
        removeNavigation: 'Remove Navigation',
        removeFooter: 'Remove Footer',
        removeSidebar: 'Remove Sidebar',
        removeComments: 'Remove Comments',
        showArticleButton: 'Show Article Extract Button'
    },
    'ja': {
        pageParseButton: 'ツイートを解析',
        extractArticle: '記事を抽出',
        exportTxt: 'TXTでエクスポート',
        exportPdf: 'PDFでエクスポート',
        previewArticle: '記事をプレビュー',
        quickSave: 'クイック保存',
        articleExtracted: '記事の抽出に成功しました',
        exportSuccess: 'エクスポート成功',
        extractFailed: '記事の抽出に失敗しました',
        exportFailed: 'エクスポート失敗',
        articleSettings: '記事設定',
        includeTitle: 'タイトルを含む',
        includeAuthor: '作者を含む',
        includeDate: '公開日を含む',
        includeSource: 'ソースを含む',
        includeWordCount: '文字数を含む',
        deduplicateContent: '重複を削除',
        optimizeParagraphs: '段落を最適化',
        removeAds: '広告を削除',
        removeNavigation: 'ナビゲーションを削除',
        removeFooter: 'フッターを削除',
        removeSidebar: 'サイドバーを削除',
        removeComments: 'コメントを削除',
        showArticleButton: '記事抽出ボタンを表示'
    },
    'ko': {
        pageParseButton: '트윗 분석',
        extractArticle: '기사 추출',
        exportTxt: 'TXT 내보내기',
        exportPdf: 'PDF 내보내기',
        previewArticle: '기사 미리보기',
        quickSave: '빠른 저장',
        articleExtracted: '기사 추출 성공',
        exportSuccess: '내보내기 성공',
        extractFailed: '기사 추출 실패',
        exportFailed: '내보내기 실패',
        articleSettings: '기사 설정',
        includeTitle: '제목 포함',
        includeAuthor: '작성자 포함',
        includeDate: '게시일 포함',
        includeSource: '소스 포함',
        includeWordCount: '단어 수 포함',
        deduplicateContent: '중복 제거',
        optimizeParagraphs: '단락 최적화',
        removeAds: '광고 제거',
        removeNavigation: '탐색 제거',
        removeFooter: '푸터 제거',
        removeSidebar: '사이드바 제거',
        removeComments: '댓글 제거',
        showArticleButton: '기사 추출 버튼 표시'
    },
    'ru': {
        pageParseButton: 'Анализ твита',
        extractArticle: 'Извлечь статью',
        exportTxt: 'Экспорт TXT',
        exportPdf: 'Экспорт PDF',
        previewArticle: 'Предпросмотр статьи',
        quickSave: 'Быстрое сохранение',
        articleExtracted: 'Статья успешно извлечена',
        exportSuccess: 'Экспорт успешен',
        extractFailed: 'Не удалось извлечь статью',
        exportFailed: 'Экспорт не удался',
        articleSettings: 'Настройки статьи',
        includeTitle: 'Включить заголовок',
        includeAuthor: 'Включить автора',
        includeDate: 'Включить дату публикации',
        includeSource: 'Включить источник',
        includeWordCount: 'Включить количество слов',
        deduplicateContent: 'Удалить дубликаты',
        optimizeParagraphs: 'Оптимизировать абзацы',
        removeAds: 'Удалить рекламу',
        removeNavigation: 'Удалить навигацию',
        removeFooter: 'Удалить подвал',
        removeSidebar: 'Удалить боковую панель',
        removeComments: 'Удалить комментарии',
        showArticleButton: 'Показать кнопку извлечения статьи'
    },
    'ar': {
        pageParseButton: 'تحليل التغريدة',
        extractArticle: 'استخراج المقال',
        exportTxt: 'تصدير TXT',
        exportPdf: 'تصدير PDF',
        previewArticle: 'معاينة المقال',
        quickSave: 'حفظ سريع',
        articleExtracted: 'تم استخراج المقال بنجاح',
        exportSuccess: 'تم التصدير بنجاح',
        extractFailed: 'فشل استخراج المقال',
        exportFailed: 'فشل التصدير',
        articleSettings: 'إعدادات المقال',
        includeTitle: 'تضمين العنوان',
        includeAuthor: 'تضمين المؤلف',
        includeDate: 'تضمين تاريخ النشر',
        includeSource: 'تضمين المصدر',
        includeWordCount: 'تضمين عدد الكلمات',
        deduplicateContent: 'إزالة التكرارات',
        optimizeParagraphs: 'تحسين الفقرات',
        removeAds: 'إزالة الإعلانات',
        removeNavigation: 'إزالة التنقل',
        removeFooter: 'إزالة التذييل',
        removeSidebar: 'إزالة الشريط الجانبي',
        removeComments: 'إزالة التعليقات',
        showArticleButton: 'إظهار زر استخراج المقال'
    },
    'fa': {
        pageParseButton: 'تجزیه توییت',
        extractArticle: 'استخراج مقاله',
        exportTxt: 'صادرات TXT',
        exportPdf: 'صادرات PDF',
        previewArticle: 'پیش نمایش مقاله',
        quickSave: 'ذخیره سریع',
        articleExtracted: 'مقاله با موفقیت استخراج شد',
        exportSuccess: 'صادرات موفق',
        extractFailed: 'استخراج مقاله ناموفق بود',
        exportFailed: 'صادرات ناموفق',
        articleSettings: 'تنظیمات مقاله',
        includeTitle: 'شامل عنوان',
        includeAuthor: 'شامل نویسنده',
        includeDate: 'شامل تاریخ انتشار',
        includeSource: 'شامل منبع',
        includeWordCount: 'شامل تعداد کلمات',
        deduplicateContent: 'حذف تکراری‌ها',
        optimizeParagraphs: 'بهینه‌سازی پاراگراف‌ها',
        removeAds: 'حذف تبلیغات',
        removeNavigation: 'حذف ناوبری',
        removeFooter: 'حذف فوتر',
        removeSidebar: 'حذف نوار کناری',
        removeComments: 'حذف نظرات',
        showArticleButton: 'نمایش دکمه استخراج مقاله'
    },
    'fr': {
        pageParseButton: 'Analyser le tweet',
        extractArticle: 'Extraire l\'article',
        exportTxt: 'Exporter TXT',
        exportPdf: 'Exporter PDF',
        previewArticle: 'Prévisualiser l\'article',
        quickSave: 'Sauvegarde rapide',
        articleExtracted: 'Article extrait avec succès',
        exportSuccess: 'Exportation réussie',
        extractFailed: 'Échec de l\'extraction de l\'article',
        exportFailed: 'Échec de l\'exportation',
        articleSettings: 'Paramètres de l\'article',
        includeTitle: 'Inclure le titre',
        includeAuthor: 'Inclure l\'auteur',
        includeDate: 'Inclure la date de publication',
        includeSource: 'Inclure la source',
        includeWordCount: 'Inclure le nombre de mots',
        deduplicateContent: 'Supprimer les doublons',
        optimizeParagraphs: 'Optimiser les paragraphes',
        removeAds: 'Supprimer les publicités',
        removeNavigation: 'Supprimer la navigation',
        removeFooter: 'Supprimer le pied de page',
        removeSidebar: 'Supprimer la barre latérale',
        removeComments: 'Supprimer les commentaires',
        showArticleButton: 'Afficher le bouton d\'extraction d\'article'
    },
    'es': {
        pageParseButton: 'Analizar tweet',
        extractArticle: 'Extraer artículo',
        exportTxt: 'Exportar TXT',
        exportPdf: 'Exportar PDF',
        previewArticle: 'Vista previa del artículo',
        quickSave: 'Guardado rápido',
        articleExtracted: 'Artículo extraído exitosamente',
        exportSuccess: 'Exportación exitosa',
        extractFailed: 'Error al extraer el artículo',
        exportFailed: 'Error en la exportación',
        articleSettings: 'Configuración del artículo',
        includeTitle: 'Incluir título',
        includeAuthor: 'Incluir autor',
        includeDate: 'Incluir fecha de publicación',
        includeSource: 'Incluir fuente',
        includeWordCount: 'Incluir recuento de palabras',
        deduplicateContent: 'Eliminar duplicados',
        optimizeParagraphs: 'Optimizar párrafos',
        removeAds: 'Eliminar anuncios',
        removeNavigation: 'Eliminar navegación',
        removeFooter: 'Eliminar pie de página',
        removeSidebar: 'Eliminar barra lateral',
        removeComments: 'Eliminar comentarios',
        showArticleButton: 'Mostrar botón de extracción de artículo'
    },
    'pt': {
        pageParseButton: 'Analisar tweet',
        extractArticle: 'Extrair Artigo',
        exportTxt: 'Exportar TXT',
        exportPdf: 'Exportar PDF',
        previewArticle: 'Visualizar Artigo',
        quickSave: 'Salvar Rápido',
        articleExtracted: 'Artigo extraído com sucesso',
        exportSuccess: 'Exportação bem-sucedida',
        extractFailed: 'Falha ao extrair o artigo',
        exportFailed: 'Falha na exportação',
        articleSettings: 'Configurações do Artigo',
        includeTitle: 'Incluir Título',
        includeAuthor: 'Incluir Autor',
        includeDate: 'Incluir Data de Publicação',
        includeSource: 'Incluir Fonte',
        includeWordCount: 'Incluir Contagem de Palavras',
        deduplicateContent: 'Remover Duplicatas',
        optimizeParagraphs: 'Otimizar Parágrafos',
        removeAds: 'Remover Anúncios',
        removeNavigation: 'Remover Navegação',
        removeFooter: 'Remover Rodapé',
        removeSidebar: 'Remover Barra Lateral',
        removeComments: 'Remover Comentários',
        showArticleButton: 'Mostrar Botão de Extração de Artigo'
    }
};

let currentExtractedArticle = null;

function getTranslation(lang, key) {
    return translations[lang]?.[key] || translations['en'][key];
}

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === "parseTwitter") {
        chrome.storage.sync.get(['apiUrl', 'language'], function(data) {
            const userLang = data.language || 'en';
            const apiUrl = data.apiUrl || `https://tweetdown.pages.dev/${userLang}?tweet=`;
            const fullUrl = apiUrl + encodeURIComponent(request.url);
            chrome.tabs.create({ url: fullUrl });
        });
    } else if (request.action === "getTranslation") {
        chrome.storage.sync.get('language', function(data) {
            const lang = data.language || 'en';
            const translation = getTranslation(lang, request.key);
            sendResponse({ translation: translation });
        });
        return true;
    } else if (request.action === "extractArticle") {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            const activeTab = tabs[0];
            
            chrome.scripting.executeScript({
                target: { tabId: activeTab.id },
                files: ['js/articleExtractor.js']
            }, function() {
                chrome.scripting.executeScript({
                    target: { tabId: activeTab.id },
                    func: function(options) {
                        return ArticleExtractor.extractArticle(options);
                    },
                    args: [request.options || {}]
                }, function(results) {
                    if (results && results[0] && results[0].result) {
                        currentExtractedArticle = results[0].result;
                        sendResponse({ 
                            success: true, 
                            article: currentExtractedArticle 
                        });
                    } else {
                        sendResponse({ 
                            success: false, 
                            error: 'Failed to extract article' 
                        });
                    }
                });
            });
        });
        return true;
    } else if (request.action === "exportArticle") {
        if (!currentExtractedArticle) {
            sendResponse({ success: false, error: 'No article extracted' });
            return;
        }
        
        const format = request.format || 'txt';
        const options = request.options || {};
        
        if (format === 'pdf') {
            const dataStr = JSON.stringify({
                article: currentExtractedArticle,
                options: options,
                format: 'pdf'
            });
            chrome.tabs.create({
                url: 'articlePreview.html#' + encodeBase64(dataStr)
            });
            sendResponse({ success: true, method: 'preview' });
        } else {
            const dataStr = JSON.stringify({
                article: currentExtractedArticle,
                options: options,
                format: format
            });
            chrome.tabs.create({
                url: 'articlePreview.html#' + encodeBase64(dataStr)
            });
            sendResponse({ success: true, method: 'preview' });
        }
        return true;
    } else if (request.action === "previewArticle") {
        if (currentExtractedArticle) {
            const dataStr = JSON.stringify({
                article: currentExtractedArticle,
                options: request.options || {},
                format: 'preview'
            });
            chrome.tabs.create({
                url: 'articlePreview.html#' + encodeBase64(dataStr)
            });
            sendResponse({ success: true });
        } else {
            sendResponse({ success: false, error: 'No article extracted' });
        }
        return true;
    } else if (request.action === "getCurrentArticle") {
        sendResponse({ article: currentExtractedArticle });
        return true;
    } else if (request.action === "setCurrentArticle") {
        currentExtractedArticle = request.article;
        sendResponse({ success: true });
        return true;
    }
});

chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab.url) {
        if (tab.url.includes('twitter.com') || tab.url.includes('x.com')) {
            chrome.storage.sync.get('showPageButton', function(data) {
                const showPageButton = data.showPageButton !== false;
                chrome.tabs.sendMessage(tabId, {action: "togglePageButton", show: showPageButton}, function(response) {
                    if (chrome.runtime.lastError) {
                        console.log("Could not establish connection: ", chrome.runtime.lastError.message);
                    }
                });
            });
        } else {
            chrome.storage.sync.get('showArticleButton', function(data) {
                const showArticleButton = data.showArticleButton !== false;
                chrome.tabs.sendMessage(tabId, {action: "toggleArticleButton", show: showArticleButton}, function(response) {
                    if (chrome.runtime.lastError) {
                        console.log("Could not establish connection for article button: ", chrome.runtime.lastError.message);
                    }
                });
            });
        }
    }
});