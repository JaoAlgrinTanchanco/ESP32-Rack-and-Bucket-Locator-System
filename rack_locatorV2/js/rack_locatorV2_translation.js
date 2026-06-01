// ===== RACK LOCATOR V2 TRANSLATIONS =====
const translations = {
    'Rack & Bucket Locator V2 - Dashboard': { ja: 'ラック & バケット ロケーター V2 - ダッシュボード' },
    'Rack & Bucket Locator V2': { ja: 'ラック & バケット ロケーター V2' },
    'Arktech Philippines, INC.': { ja: 'Arktech フィリピン, INC.' },
    'Welcome': { ja: 'ようこそ' },
    'RED': { ja: '赤' },
    'BLUE': { ja: '青' },
    'GREEN': { ja: '緑' },
    'CYAN': { ja: 'シアン' },
    'PURPLE': { ja: '紫' },
    'WHITE': { ja: '白' },
    'Back to Warehouses': { ja: '倉庫に戻る' },
    'Logout': { ja: 'ログアウト' },
    'List of Items': { ja: 'アイテムリスト' },
    'Multi Search (Multiple pTags):': { ja: '複数検索 (複数のpTags):' },
    'Type PTAG and press Enter...': { ja: 'PTAGを入力してEnterを押してください...' },
    'Search': { ja: '検索' },
    'Reset All': { ja: 'すべてリセット' },
    'PTAG': { ja: 'PTAG' },
    'Item Lot': { ja: 'アイテムロット' },
    'Location': { ja: 'ロケーション' },
    'Status': { ja: 'ステータス' },
    'Last Updated': { ja: '最終更新日時' },
    'Action': { ja: 'アクション' },
    'Searching': { ja: '検索中' },
    'Idle': { ja: 'アイドル' },
    'SEARCHING...': { ja: '検索中...' },
    'IDLE...': { ja: 'アイドル...' },
    'Are you sure you want to logout? This will end your current session.': { ja: 'ログアウトしてもよろしいですか？現在のセッションが終了します。' },
    'Cancel': { ja: 'キャンセル' },
    'Confirm': { ja: ' 確認' },
    'Searching database... Please wait.': { ja: 'データベースを検索しています... お待ちください。' },
    'Reset in progress... Please wait.': { ja: 'リセット中... お待ちください。' },
    'Confirm Logout': { ja: 'ログアウトを確認' },
    'User': { ja: 'ユーザー' },
    'Resetting': { ja: 'リセット中' },
    'Logout': { ja: 'ログアウト' },
    'My Search Results': { ja: '私の検索結果' },
    'Other Users\' Active Searches': { ja: '他のユーザーのアクティブな検索' },
    'Searched By': { ja: '検索者' },
    'Confirm Reset': { ja: 'リセットを確認' },
    'Are you sure you want to reset all your searches? This will remove all your currently active search results and cannot be undone.': { ja: '検索履歴をすべてリセットしてもよろしいですか？リセットすると、現在有効な検索結果がすべて削除され、元に戻すことはできません。' }
};

let currentLanguage = 'en';

// ===== TRANSLATION FUNCTION =====
function t(text) {
    if (currentLanguage === 'ja' && translations[text] && translations[text].ja) {
        return translations[text].ja;
    }
    return text;
}

// ===== LANGUAGE DETECTION =====
function detectLanguageChange() {
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        null,
        false
    );
    
    let node;
    let isJapanese = false;
    while (node = walker.nextNode()) {
        const text = node.textContent;
        if (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(text)) {
            isJapanese = true;
            break;
        }
    }
    
    if (isJapanese && currentLanguage !== 'ja') {
        currentLanguage = 'ja';
        applyPageTranslations();
    } else if (!isJapanese && currentLanguage !== 'en') {
        currentLanguage = 'en';
        applyPageTranslations();
    }
}

// ===== APPLY PAGE TRANSLATIONS =====
function applyPageTranslations() {
    // Translate page title
    const pageTitle = document.getElementById('warehouseTitle');
    if (pageTitle) {
        pageTitle.textContent = t(pageTitle.textContent);
    }
    
    // Translate welcome text
    const welcomeTextEl = document.querySelector('.welcome-text');
    if (welcomeTextEl) {
        const strongEl = welcomeTextEl.querySelector('strong');
        const colorIndicator = welcomeTextEl.querySelector('#colorIndicator');
        
        if (strongEl) {
            const employeeName = strongEl.textContent;
            welcomeTextEl.innerHTML = `${t('Welcome')}, <strong>${employeeName}</strong>`;
            
            // Re-append the color indicator if it existed
            if (colorIndicator) {
                welcomeTextEl.appendChild(colorIndicator);
                
                // Translate the color label text inside the indicator
                const colorLabel = colorIndicator.querySelector('#colorLabel');
                if (colorLabel) {
                    const colorCode = colorLabel.getAttribute('data-color');
                    if (colorCode) {
                        colorLabel.textContent = t(colorCode);
                    }
                }
            }
        }
    }
    
    // Translate navbar buttons
    const backBtn = document.querySelector('.navbar-btn');
    if (backBtn) {
        const icon = backBtn.querySelector('i');
        const iconHtml = icon ? icon.outerHTML : '';
        backBtn.innerHTML = `${iconHtml} ${t('Back to Warehouses')}`;
    }
    
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        const icon = logoutBtn.querySelector('i');
        const iconHtml = icon ? icon.outerHTML : '';
        logoutBtn.innerHTML = `${iconHtml} ${t('Logout')}`;
    }
    
    // Translate filter labels
    document.querySelectorAll('.rack-filter-label').forEach(label => {
        const text = label.textContent.trim();
        if (translations[text]) {
            label.textContent = t(text);
        }
    });
    
    // Translate search input placeholder
    const multiSearchInput = document.getElementById('multiSearchInput');
    if (multiSearchInput) {
        multiSearchInput.placeholder = t('Type PTAG and press Enter...');
    }
    
    // Translate buttons
    document.querySelectorAll('.btn-search').forEach(btn => {
        const icon = btn.querySelector('i');
        if (icon && btn.textContent.includes('Search')) {
            btn.innerHTML = `${icon.outerHTML} ${t('Search')}`;
        }
    });
    
    document.querySelectorAll('.btn-reset').forEach(btn => {
        const icon = btn.querySelector('i');
        if (icon && btn.textContent.includes('Reset')) {
            btn.innerHTML = `${icon.outerHTML} ${t('Reset All')}`;
        }
    });
    
    // Translate section headings
    document.querySelectorAll('.rack-section h3').forEach(heading => {
        const text = heading.textContent.trim();
        if (translations[text]) {
            heading.textContent = t(text);
        }
    });
    
    // Translate table headers
    document.querySelectorAll('table thead th').forEach(th => {
        const text = th.textContent.trim();
        if (translations[text]) {
            th.textContent = t(text);
        }
    });
    
    // Translate status badges/values in table
    document.querySelectorAll('table tbody td').forEach(td => {
        const text = td.textContent.trim();
        if (translations[text]) {
            td.textContent = t(text);
        }
    });
}

// ===== RETRANSLATE TABLE CONTENT =====
// Call this function after table is populated with data
function retranslateTableContent() {
    if (currentLanguage === 'ja') {
        document.querySelectorAll('table tbody td').forEach(td => {
            const text = td.textContent.trim();
            if (translations[text]) {
                td.textContent = t(text);
            }
        });
    }
}

// ===== TRANSLATE MODALS =====
// Call this function before opening modals to ensure they are translated
function translateModals() {
    if (currentLanguage === 'ja') {
        // Translate iziModal titles dynamically
        // Update logout modal
        const logoutModalHeader = document.querySelector('#logoutModal .iziModal-header');
        if (logoutModalHeader) {
            const titleEl = logoutModalHeader.querySelector('h2');
            if (titleEl) {
                titleEl.textContent = t('Confirm Logout');
            }
        }
        
        // Update loading modal
        const loadingModalHeader = document.querySelector('#loadingModal .iziModal-header');
        if (loadingModalHeader) {
            const titleEl = loadingModalHeader.querySelector('h2');
            if (titleEl) {
                titleEl.textContent = t('Searching');
            }
        }
        
        // Update reset modal
        const resetModalHeader = document.querySelector('#resetModal .iziModal-header');
        if (resetModalHeader) {
            const titleEl = resetModalHeader.querySelector('h2');
            if (titleEl) {
                titleEl.textContent = t('Resetting');
            }
        }
        
        // Update reset confirmation modal header
        const resetConfirmModalHeader = document.querySelector('#resetConfirmModal .iziModal-header');
        if (resetConfirmModalHeader) {
            const titleEl = resetConfirmModalHeader.querySelector('h2');
            if (titleEl) {
                titleEl.textContent = t('Confirm Reset');
            }
        }
        
        // Translate modal content
        document.querySelectorAll('#logoutModal p, #loadingModal p, #resetModal p, #resetConfirmModal p').forEach(p => {
            const text = p.textContent.trim();
            if (translations[text]) {
                p.textContent = t(text);
            }
        });
        
        // Translate modal buttons
        document.querySelectorAll('#logoutModal button, #loadingModal button, #resetModal button, #resetConfirmModal button').forEach(btn => {
            const text = btn.textContent.trim();
            if (translations[text]) {
                btn.textContent = t(text);
            }
        });
    }
}
