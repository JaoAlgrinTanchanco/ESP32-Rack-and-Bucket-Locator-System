let userName = window.userNameData || 'Unknown';
let employeeColor = window.employeeColorData || 'WHITE';

// ===== NOTIFICATION ANIMATIONS =====
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {

    employeeColor = window.employeeColorData || 'WHITE';
    userName = window.userNameData || 'Unknown';
    // Hide table on initial page load (search-only display)
    const tbody = document.getElementById('bucketsTableBody');
    if (tbody) {
        tbody.innerHTML = '';
    }
    
    // Hide other users section on initial page load
    const otherUsersSection = document.getElementById('otherUsersSection');
    if (otherUsersSection) {
        otherUsersSection.style.display = 'none';
    }

    // ===== COLOR MAP =====
    const colorMap = {
        'RED': '#dc3545',
        'BLUE': '#0d6efd',
        'GREEN': '#198754',
        'CYAN': '#00FFFF',
        'PURPLE': '#6f42c1',
        'WHITE': '#6c757d'
    };

    // Set employee color indicator
    const colorHex = colorMap[employeeColor] || '#6c757d';
    document.getElementById('colorDot').style.backgroundColor = colorHex;
    document.getElementById('colorLabel').textContent = t(employeeColor);
    document.getElementById('colorLabel').setAttribute('data-color', employeeColor);
    document.getElementById('colorIndicator').title = `Your assigned color: ${employeeColor}`;

    // Start detecting language changes (used for applying translations)
    setInterval(detectLanguageChange, 300);

    // Load and display currently active buckets on page load
    loadActiveBucketsOnPageLoad();
    displayMultiSearchTags();
    
    // Start periodic polling for active buckets (cross-user sync every 5 seconds)
    startActiveBucketsPolling();
    
    // iziModal for logout confirmation
    $('#logoutModal').iziModal({
        title: 'Confirm Logout',
        headerColor: '#F96063',
        width: 450,
        icon: 'fa fa-sign-out-alt',
        zindex: 9999,
        overlay: true,
        overlayClose: false,
        closeButton: true,
        padding: 35
    });
    
    // iziModal for reset confirmation
    $('#resetConfirmModal').iziModal({
        title: 'Confirm Reset',
        headerColor: '#6c757d',
        width: 450,
        icon: 'fa fa-exclamation-triangle',
        zindex: 9999,
        overlay: true,
        overlayClose: false,
        closeButton: true,
        padding: 35
    });
  
    // iziModal for loading/searching
    $('#loadingModal').iziModal({
        title: 'Searching',
        headerColor: '#667eea',
        width: 400,
        icon: 'fa fa-spinner',
        zindex: 9999,
        overlay: true,
        overlayClose: false,
        closeButton: false,
        padding: 35,
        autoOpen: false
    });

    // iziModal for resetting
    $('#resetModal').iziModal({
        title: 'Resetting',
        headerColor: '#667eea',
        width: 400,
        icon: 'fa fa-spinner',
        zindex: 9999,
        overlay: true,
        overlayClose: false,
        closeButton: false,
        padding: 35,
        autoOpen: false
    });
    
    // iziModal for logout loading
    $('#logoutLoadingModal').iziModal({
        title: 'Logging Out',
        headerColor: '#ff6b6b',
        width: 400,
        icon: 'fa fa-spinner',
        zindex: 9999,
        overlay: true,
        overlayClose: false,
        closeButton: false,
        padding: 35,
        autoOpen: false
    });
    
    // iziModal for notifications
    $('#notificationModal').iziModal({
        title: 'Search Conflict',
        headerColor: '#667eea',
        width: 450,
        icon: 'fa fa-exclamation-circle',
        zindex: 9999,
        overlay: true,
        overlayClose: false,
        closeButton: true,
        padding: 35,
        autoOpen: false
    });
    
    $(document).on('click', '#closeNotificationBtn', function() {
        $('#notificationModal').iziModal('close');
    });

    $(document).on('click', '#cancelLogoutBtn', function() {
        $('#logoutModal').iziModal('close');
    });
    
    $(document).on('click', '#confirmLogoutBtn', function() {
        $('#logoutModal').iziModal('close');
        translateModals();
        $('#logoutLoadingModal').iziModal('open');
        
        fetch('../logout.php', { method: 'POST' }).then(() => {
            window.location.href = '../login.php';
        }).catch(() => {
            window.location.href = '../login.php';
        });
    });
    
    // Reset confirmation handlers
    $(document).on('click', '#cancelResetBtn', function() {
        $('#resetConfirmModal').iziModal('close');
    });
    
    $(document).on('click', '#confirmResetBtn', function() {
        $('#resetConfirmModal').iziModal('close');
        performReset(); // Execute the actual reset
    });
    
    // Hover effects
    $(document).on('mouseenter', '#cancelLogoutBtn', function() {
        $(this).css({'background': '#e8e8e8', 'box-shadow': '0 2px 8px rgba(0,0,0,0.1)'});
    }).on('mouseleave', '#cancelLogoutBtn', function() {
        $(this).css({'background': '#f8f9fa', 'box-shadow': 'none'});
    });
    
    $(document).on('mouseenter', '#confirmLogoutBtn', function() {
        $(this).css({'background': '#e63946', 'box-shadow': '0 4px 12px rgba(230,57,70,0.3)', 'transform': 'translateY(-2px)'});
    }).on('mouseleave', '#confirmLogoutBtn', function() {
        $(this).css({'background': '#ff6b6b', 'box-shadow': 'none', 'transform': 'translateY(0)'});
    });
});

// ===== Reset Button =====
function resetAll() {
    // Show confirmation modal
    translateModals();
    $('#resetConfirmModal').iziModal('open');
}

// ===== Perform Reset (after confirmation) =====
function performReset() {
    stopStatusPolling();
    stopActiveBucketsPolling();
    
    // Show loading modal
    translateModals();
    $('#resetModal').iziModal('open');
    
    // Turn off all multi-search buckets
    let resetPromises = [];
    currentActiveMultiBuckets.forEach(bucket => {
        const promise = new Promise((resolve) => {
            $.ajax({
                type: 'POST',
                url: 'toggle_bucket.php',
                data: {
                    productionTag: bucket.productionTag,
                    lotNumber: bucket.lotNumber,
                    status: 0,
                    userName: userName,
                    active_color: employeeColor,
                    test_mode: window.testMode
                },
                dataType: 'json',
                complete: function() {
                    resolve();
                }
            });
        });
        resetPromises.push(promise);
    });
    
    // Wait for all deactivations to complete
    Promise.all(resetPromises).then(() => {
        // Clear multi-search trackers
        selectedMultiTags = [];
        currentActiveMultiBuckets = [];
        
        // Clear multi-search UI
        displayMultiSearchTags();
        const errorDiv = document.getElementById('multiSearchError');
        errorDiv.style.display = 'none';
        
        // Clear Table 1 ONLY (My Search Results)
        const tbody = document.getElementById('bucketsTableBody');
        tbody.innerHTML = '';
        
        // Restart polling
        startActiveBucketsPolling();
        
        // Hide loading modal
        $('#resetModal').iziModal('close');
    });
}

// ===== NOTIFICATION TOAST =====
function showNotification(message) {
    // Create toast element
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #17A2B8;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 10000;
        font-size: 14px;
        font-weight: 500;
        animation: slideIn 0.3s ease-in-out;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    // Auto-remove after 3 seconds
    setTimeout(function() {
        toast.style.animation = 'slideOut 0.3s ease-in-out';
        setTimeout(function() {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// ===== NOTIFICATION MODAL (Search Conflict) =====
function showConflictNotification(message) {
    document.getElementById('notificationMessage').textContent = message;
    $('#notificationModal').iziModal('open');
}

// ===== MULTI-SEARCH VARIABLES =====
let selectedMultiTags = []; // Array of {ptag, lotNumber, location}
let currentActiveMultiBuckets = []; // Array of currently active multi-search buckets

function loadActiveBucketsOnPageLoad() {
    // Fetch all currently active buckets (status = 1) from database
    $.ajax({
        type: 'GET',
        url: 'fetch_buckets.php',
        data: {
            active_only: 1,  // Signal to fetch only active buckets
            test_mode: window.testMode,
            ajax: 1
        },
        dataType: 'json',
        success: function(buckets) {
            console.log('Active buckets returned:', buckets);
            if (buckets && buckets.length > 0) {
                console.log('Found ' + buckets.length + ' active bucket(s), displaying...');
                // Display all active buckets
                updateTableWithResults(buckets);
                
                // Populate multi-search tags display
                displayMultiSearchTags();
                
                // Start polling for active bucket status changes
                startStatusPolling();
                
                // Only update multi-search tracker with USER's OWN buckets, NOT other users' buckets
                const userBucketsOnLoad = buckets.filter(b => b.lastToggledBy === userName);
                if (userBucketsOnLoad.length > 0) {
                    currentActiveMultiBuckets = userBucketsOnLoad.map(b => ({
                        productionTag: b.productionTag,
                        lotNumber: b.lotNumber
                    }));
                    console.log('Multi-search buckets (user only):', currentActiveMultiBuckets);
                }
            } else {
                console.log('No active buckets found');
            }
        },
        error: function(xhr, status, error) {
            console.error('Error loading active buckets:', error);
            console.error('Response:', xhr.responseText);
        }
    });
}

// ===== MULTI-SEARCH FUNCTIONS =====
// Single search (searchItems) has been removed - only multi-search is now active
function addTagToMultiSearch() {
    const input = document.getElementById('multiSearchInput');
    const ptag = input.value.trim().toUpperCase();
    const errorDiv = document.getElementById('multiSearchError');
    
    // Clear previous error
    errorDiv.style.display = 'none';
    errorDiv.innerHTML = '';
    
    // Validation
    if (!ptag) {
        return;
    }
    
    // Check if PTAG already added
    if (selectedMultiTags.find(t => t.ptag === ptag)) {
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> "${ptag}" is already added`;
        errorDiv.style.display = 'block';
        input.value = '';
        return;
    }
    
    // Show loading modal while validating
    translateModals();
    $('#loadingModal').iziModal('open');
    
    // Validate PTAG exists in database
    validatePTagExists(ptag, function(exists, bucketData) {
        // Hide loading modal after validation
        $('#loadingModal').iziModal('close');
        
        if (exists && bucketData) {
            // Add to selectedMultiTags
            selectedMultiTags.push({
                ptag: ptag,
                lotNumber: bucketData.lotNumber,
                location: bucketData.location,
                inputDateTime: bucketData.inputDateTime
            });
            
            // Clear input and display tags
            input.value = '';
            displayMultiSearchTags();
        } else {
            errorDiv.innerHTML = `<i class="fas fa-times-circle"></i> "${ptag}" not found in database`;
            errorDiv.style.display = 'block';
        }
    });
}

function validatePTagExists(ptag, callback) {
    $.ajax({
        type: 'GET',
        url: 'fetch_buckets.php',
        data: {
            search: ptag,
            test_mode: window.testMode,
            ajax: 1
        },
        dataType: 'json',
        success: function(buckets) {
            if (buckets.length > 0) {
                let exactMatch = buckets.find(b => b.productionTag.toUpperCase() === ptag.toUpperCase());
                if (exactMatch) {
                    callback(true, exactMatch);
                } else {
                    callback(false, null);
                }
            } else {
                callback(false, null);
            }
        },
        error: function(xhr, status, error) {
            console.error('Validation error:', error);
            callback(false, null);
        }
    });
}

function displayMultiSearchTags() {
    const container = document.getElementById('tagsContainer');
    const input = document.getElementById('multiSearchInput');
    
    // Clear container but keep input
    container.innerHTML = '';
    
    // Display all tags
    selectedMultiTags.forEach(tag => {
        const tagElement = document.createElement('div');
        tagElement.style.cssText = `
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px 12px;
            background: #007bff;
            color: white;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 600;
        `;
        tagElement.innerHTML = `
            ${tag.ptag}
            <i class="fas fa-times" onclick="removeTagFromMultiSearch('${tag.ptag}')" style="cursor: pointer; font-size: 14px;"></i>
        `;
        container.appendChild(tagElement);
    });
    
    // Re-add input field
    const inputWrapper = document.createElement('input');
    inputWrapper.type = 'text';
    inputWrapper.id = 'multiSearchInput';
    inputWrapper.className = 'rack-filter-dropdown';
    inputWrapper.placeholder = 'Type PTAG and press Enter...';
    inputWrapper.onkeypress = function(e) {
        if (e.key === 'Enter') addTagToMultiSearch();
    };
    inputWrapper.style.cssText = 'flex: 1; min-width: 200px; border: none; background: transparent; padding: 6px 0;';
    container.appendChild(inputWrapper);
}

function removeTagFromMultiSearch(ptag) {
    selectedMultiTags = selectedMultiTags.filter(t => t.ptag !== ptag);
    displayMultiSearchTags();
    
    // Clear error message
    const errorDiv = document.getElementById('multiSearchError');
    errorDiv.style.display = 'none';
}

function searchMultiItems() {
    // Clear error message
    const errorDiv = document.getElementById('multiSearchError');
    errorDiv.style.display = 'none';
    
    if (selectedMultiTags.length === 0) {
        errorDiv.innerHTML = '<i class="fas fa-info-circle"></i> Please add at least one PTAG to search';
        errorDiv.style.display = 'block';
        return;
    }
    
    // Check if any of the selected PTAGs are already being searched by another user
    const tbody2 = document.getElementById('otherUsersTableBody');
    const otherUserRows = Array.from(tbody2.getElementsByTagName('tr'));
    
    for (let tag of selectedMultiTags) {
        const conflictingRow = otherUserRows.find(row => {
            const lotNumber = row.getAttribute('data-lot-number');
            const statusText = row.querySelector('.status-badge') ? row.querySelector('.status-badge').textContent : '';
            return lotNumber === tag.lotNumber && statusText.includes('Searching');
        });
        
        if (conflictingRow) {
            const conflictingUser = conflictingRow.getAttribute('data-toggled-by');
            showConflictNotification(`${tag.ptag} is already being searched by ${conflictingUser}`);
            return;
        }
    }
    
    // Show loading modal
    translateModals();
    $('#loadingModal').iziModal('open');
    
    // Temporarily stop polling to prevent race conditions
    stopStatusPolling();
    stopActiveBucketsPolling();
    
    // Collect all buckets to be deactivated
    let bucketsToDeactivate = [];
    
    // Collect multi-search buckets
    if (currentActiveMultiBuckets.length > 0) {
        bucketsToDeactivate = bucketsToDeactivate.concat(currentActiveMultiBuckets);
    }
    
    // Show consolidated notification based on count
    if (bucketsToDeactivate.length > 0) {
        let notificationMessage = '';
        if (bucketsToDeactivate.length === 1) {
            notificationMessage = `${bucketsToDeactivate[0].productionTag} has been set to Idle`;
        } else if (bucketsToDeactivate.length <= 3) {
            let ptagList = bucketsToDeactivate.map(b => b.productionTag).join(', ');
            notificationMessage = `${ptagList} have been set to Idle`;
        } else {
            notificationMessage = `${bucketsToDeactivate.length} buckets have been set to Idle`;
        }
        showNotification(notificationMessage);
    }
    
    // BEFORE showing new results, turn off all previous active buckets
    let deactivationPromises = [];
    if (currentActiveMultiBuckets.length > 0) {
        currentActiveMultiBuckets.forEach(bucket => {
            const promise = new Promise((resolve) => {
                $.ajax({
                    type: 'POST',
                    url: 'toggle_bucket.php',
                    data: {
                        productionTag: bucket.productionTag,
                        lotNumber: bucket.lotNumber,
                        status: 0,
                        userName: userName,
                        active_color: employeeColor,
                        test_mode: window.testMode
                    },
                    dataType: 'json',
                    complete: function() {
                        resolve();
                    }
                });
            });
            deactivationPromises.push(promise);
        });
    }
    
    // Wait for all deactivations to complete, then proceed
    Promise.all(deactivationPromises).then(() => {
        // Prepare data to display (with led_status = 1)
        let bucketDataToDisplay = selectedMultiTags.map(tag => ({
            productionTag: tag.ptag,
            lotNumber: tag.lotNumber,
            location: tag.location,
            inputDateTime: tag.inputDateTime,
            led_status: 1,
            lastToggledBy: userName
        }));
        
        // Display all selected buckets in Table 1 only
        updateMySearchTable(bucketDataToDisplay);
        
        // Clear multi-search input field
        document.getElementById('multiSearchInput').value = '';
        
        // Update current active multi buckets
        currentActiveMultiBuckets = selectedMultiTags.map(tag => ({
            productionTag: tag.ptag,
            lotNumber: tag.lotNumber
        }));
        
        // Toggle ON all buckets in database
        let activationPromises = [];
        selectedMultiTags.forEach(tag => {
            const promise = new Promise((resolve) => {
                $.ajax({
                    type: 'POST',
                    url: 'toggle_bucket.php',
                    data: {
                        productionTag: tag.ptag,
                        lotNumber: tag.lotNumber,
                        status: 1,
                        userName: userName,
                        active_color: employeeColor,
                        test_mode: window.testMode
                    },
                    dataType: 'json',
                    complete: function() {
                        resolve();
                    }
                });
            });
            activationPromises.push(promise);
        });
        
        // Wait for all activations to complete, then restart polling and close modal
        Promise.all(activationPromises).then(() => {
            // Restart polling
            startStatusPolling();
            startActiveBucketsPolling();
            
            // Hide loading modal
            $('#loadingModal').iziModal('close');
        });
    });
}

function updateTableWithResults(buckets) {
    // Split buckets into user's buckets and other users' buckets
    const userBuckets = buckets.filter(b => b.lastToggledBy === userName);
    const otherUserBuckets = buckets.filter(b => b.lastToggledBy !== userName);
    
    // Update Table 1 (My Search Results)
    updateMySearchTable(userBuckets);
    
    // Update Table 2 (Other Users' Active Searches)
    updateOtherUsersTable(otherUserBuckets);
}

function updateMySearchTable(buckets) {
    const tbody = document.getElementById('bucketsTableBody');
    tbody.innerHTML = '';
    
    buckets.forEach(bucket => {
        const led_status = bucket.led_status ?? 0;
        const status_badge = led_status == 1 ? '<span class="status-badge status-searching"><i class="fas fa-spinner"></i> Searching...</span>' : '<span class="status-badge status-idle">Idle</span>';
        const toggle_icon = led_status == 1 ? 'fa-toggle-on btn-found' : 'fa-toggle-off btn-locate';
        const input_date = bucket.inputDateTime ? new Date(bucket.inputDateTime).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'N/A';
        
        tbody.innerHTML += `
            <tr data-lot-number="${bucket.lotNumber}" data-toggled-by="${bucket.lastToggledBy ?? 'Unknown'}">
                <td class="bucket-id">${bucket.productionTag}</td>
                <td class="item-lot">${bucket.lotNumber}</td>
                <td class="rack-slot">${bucket.location ?? 'N/A'}</td>
                <td>${status_badge}</td>
                <td class="last-toggled-by">${input_date}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-${led_status == 1 ? 'found' : 'locate'}" onclick="toggleBucketStatus('${bucket.productionTag}', ${led_status == 1 ? 0 : 1})" title="${led_status == 1 ? 'Click to mark as found' : 'Click to search'}">
                            <i class="fas ${toggle_icon}"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
}

function updateOtherUsersTable(buckets) {
    const tbody = document.getElementById('otherUsersTableBody');
    const section = document.getElementById('otherUsersSection');
    tbody.innerHTML = '';
    
    buckets.forEach(bucket => {
        const led_status = bucket.led_status ?? 0;
        const status_badge = led_status == 1 ? '<span class="status-badge status-searching"><i class="fas fa-spinner"></i> Searching...</span>' : '<span class="status-badge status-idle">Idle</span>';
        const input_date = bucket.inputDateTime ? new Date(bucket.inputDateTime).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'N/A';
        
        tbody.innerHTML += `
            <tr data-lot-number="${bucket.lotNumber}" data-toggled-by="${bucket.lastToggledBy ?? 'Unknown'}">
                <td class="bucket-id">${bucket.productionTag}</td>
                <td class="item-lot">${bucket.lotNumber}</td>
                <td class="rack-slot">${bucket.location ?? 'N/A'}</td>
                <td>${status_badge}</td>
                <td class="last-toggled-by">${input_date}</td>
                <td style="text-align: center; font-weight: 500; color: #666;">${bucket.lastToggledBy ?? 'Unknown'}</td>
            </tr>
        `;
    });
    
    // Show/hide section based on whether there are rows
    section.style.display = buckets.length > 0 ? 'block' : 'none';
}

function toggleSearchResults(records, newStatus) {
    if (records.length === 0) return;
    
    // ===== UPDATE ALL UI IMMEDIATELY (Client-side only) =====
    records.forEach(record => {
        const productionTag = record.productionTag;
        const button = record.row.querySelector('button[onclick*="toggleBucketStatus"]');
        const statusBadge = $(button).closest('tr').find('.status-badge');
        
        if (newStatus == 1) {
            $(button).find('i').removeClass('btn-locate').addClass('btn-found');
            $(button).find('i').removeClass('fa-toggle-off').addClass('fa-toggle-on');
            $(button).attr('title', 'Click to mark as found');
            $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 0)`);
            statusBadge.removeClass('status-idle').addClass('status-searching');
            statusBadge.text('Searching...');
        } else {
            $(button).find('i').removeClass('btn-found').addClass('btn-locate');
            $(button).find('i').removeClass('fa-toggle-on').addClass('fa-toggle-off');
            $(button).attr('title', 'Click to search');
            $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 1)`);
            statusBadge.removeClass('status-searching').addClass('status-idle');
            statusBadge.text('Idle');
        }
        
        // ===== SAVE TO DATABASE IN BACKGROUND =====
        const lotNumber = record.row.querySelector('.item-lot').textContent;
        $.ajax({
            type: 'POST',
            url: 'toggle_bucket.php',
            data: {
                productionTag: productionTag,
                lotNumber: lotNumber,
                status: newStatus,
                userName: userName,
                active_color: employeeColor,
                test_mode: window.testMode
            },
            dataType: 'json',
            success: function(response) {
                if (!response.success) {
                    console.error('Failed to update:', productionTag, response.error);
                }
            },
            error: function(xhr, status, error) {
                console.error('AJAX Error for', productionTag, ':', error);
            }
        });
    });
    
}

// ===== TOGGLE BUCKET STATUS =====
function toggleBucketStatus(productionTag, newStatus) {
    // Find the button that was clicked
    const button = $(`button[onclick*="toggleBucketStatus('${productionTag}'"]`)[0];
    const row = $(button).closest('tr');
    const statusBadge = row.find('.status-badge');
    
    // Store original state in case we need to revert
    const originalStatus = 1 - newStatus; // opposite of newStatus
    
    // Get lot number for database operations
    const lotNumber = row.find('.item-lot').text();
    
    // ===== 1. UPDATE UI IMMEDIATELY (No waiting for DB) =====
    if (newStatus == 1) {
        // Change to searching state
        $(button).find('i').removeClass('btn-locate').addClass('btn-found');
        $(button).find('i').removeClass('fa-toggle-off').addClass('fa-toggle-on');
        $(button).attr('title', 'Click to mark as found');
        $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 0)`);
        statusBadge.removeClass('status-idle').addClass('status-searching');
        statusBadge.text('Searching...');
    } else {
        // Change to idle state
        $(button).find('i').removeClass('btn-found').addClass('btn-locate');
        $(button).find('i').removeClass('fa-toggle-on').addClass('fa-toggle-off');
        $(button).attr('title', 'Click to search');
        $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 1)`);
        statusBadge.removeClass('status-searching').addClass('status-idle');
        statusBadge.text('Idle');
    }
    
    // ===== 2. SEND TO DATABASE IN BACKGROUND =====
    $.ajax({
            type: 'POST',
            url: 'toggle_bucket.php',
            data: {
                productionTag: productionTag,
                lotNumber: lotNumber,
                status: newStatus,
                userName: userName,
                active_color: employeeColor,
                test_mode: window.testMode
            },
            dataType: 'json',
            success: function(response) {
                if (!response.success) {
                    // If server update fails, revert the UI
                    console.error('Failed to update:', response.error);
                    
                    // Revert button
                    if (newStatus == 1) {
                        $(button).find('i').removeClass('btn-found').addClass('btn-locate');
                        $(button).find('i').removeClass('fa-toggle-on').addClass('fa-toggle-off');
                        $(button).attr('title', 'Click to search');
                        $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 1)`);
                    } else {
                        $(button).find('i').removeClass('btn-locate').addClass('btn-found');
                        $(button).find('i').removeClass('fa-toggle-off').addClass('fa-toggle-on');
                        $(button).attr('title', 'Click to mark as found');
                        $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 0)`);
                    }
                    
                    // Revert badge
                    const originalStatus = 1 - newStatus;
                    const originalBadge = originalStatus == 1 ? 'status-searching' : 'status-idle';
                    const originalText = originalStatus == 1 ? 'Searching...' : 'Idle';
                    statusBadge.removeClass('status-searching status-idle').addClass(originalBadge);
                    statusBadge.text(originalText);
                    
                    alert('Error: ' + response.error);
                }
            },
            error: function(xhr, status, error) {
                console.error('AJAX Error:', error);
                
                // Revert UI on network error
                if (newStatus == 1) {
                    $(button).find('i').removeClass('btn-found').addClass('btn-locate');
                    $(button).find('i').removeClass('fa-toggle-on').addClass('fa-toggle-off');
                    $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 1)`);
                } else {
                    $(button).find('i').removeClass('btn-locate').addClass('btn-found');
                    $(button).find('i').removeClass('fa-toggle-off').addClass('fa-toggle-on');
                    $(button).attr('onclick', `toggleBucketStatus('${productionTag}', 0)`);
                }
                
                const originalStatus = 1 - newStatus;
                const originalBadge = originalStatus == 1 ? 'status-searching' : 'status-idle';
                const originalText = originalStatus == 1 ? 'Searching...' : 'Idle';
                statusBadge.removeClass('status-searching status-idle').addClass(originalBadge);
                statusBadge.text(originalText);
                
                alert('Failed to update status. Please try again.');
            }
        });
}


// ===== EDIT BUCKET SLOT =====
function editBucketSlot(bucketId, currentSlot, rackId) {
    document.getElementById('newSlotSelect').value = currentSlot;
    $('#editSlotModal').iziModal('open');
}

function updateBucketSlot(newSlot) {
    console.log('Updating slot to:', newSlot);
    $('#editSlotModal').iziModal('close');
    $('#successModal').iziModal('open');
}

// ===== LOGOUT =====
function logout() {
    translateModals();
    $('#logoutModal').iziModal('open');
}

// ===== BACK TO WAREHOUSES =====
function backToWarehouses() {
    window.location.href = '../warehouse.php';
}
