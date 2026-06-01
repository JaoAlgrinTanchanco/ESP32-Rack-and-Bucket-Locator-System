// ===== STATUS POLLING VARIABLES =====
let statusPollingInterval = null; // Global interval ID for status polling
let activeBucketsPollingInterval = null; // Global interval ID for active buckets polling (cross-user sync)

// ===== STATUS POLLING FUNCTIONS =====
function startStatusPolling() {
    // Only start if no polling is active
    if (statusPollingInterval) return;
    
    // Poll every 3 seconds 
    statusPollingInterval = setInterval(function() {
        pollTableStatus();
    }, 3000);
}

function stopStatusPolling() {
    // Clear the polling interval
    if (statusPollingInterval) {
        clearInterval(statusPollingInterval);
        statusPollingInterval = null;
    }
}

// ===== ACTIVE BUCKETS POLLING FUNCTIONS (Cross-user sync) =====
function startActiveBucketsPolling() {
    // Only start if no polling is active
    if (activeBucketsPollingInterval) return;
    
    // Poll every 3 seconds to sync active buckets
    activeBucketsPollingInterval = setInterval(function() {
        pollActiveBuckets();
    }, 3000);
}

function stopActiveBucketsPolling() {
    // Clear the polling interval
    if (activeBucketsPollingInterval) {
        clearInterval(activeBucketsPollingInterval);
        activeBucketsPollingInterval = null;
    }
}

function pollActiveBuckets() {
    // Fetch all currently active buckets from database
    $.ajax({
        type: 'GET',
        url: 'fetch_buckets.php',
        data: {
            active_only: 1,
            ajax: 1
        },
        dataType: 'json',
        success: function(buckets) {
            console.log('Polling: Active buckets refreshed:', buckets.length);
            
            if (buckets && buckets.length > 0) {
                // Update tables smartly (merge, don't replace)
                updateTablesFromPolling(buckets);
                
                // Start status polling if not already running
                startStatusPolling();
            } else {
                // No active buckets - clear both tables only if truly empty
                const tbody1 = document.getElementById('bucketsTableBody');
                const tbody2 = document.getElementById('otherUsersTableBody');
                if (tbody1.getElementsByTagName('tr').length > 0) tbody1.innerHTML = '';
                if (tbody2.getElementsByTagName('tr').length > 0) tbody2.innerHTML = '';
                
                // Hide other users section when no active buckets
                const section = document.getElementById('otherUsersSection');
                if (section) {
                    section.style.display = 'none';
                }
                
                stopStatusPolling();
            }
        },
        error: function(xhr, status, error) {
            console.error('Active buckets polling error:', error);
            // Continue polling even on error
        }
    });
}

function updateTablesFromPolling(buckets) {
    // Split buckets by user
    const userBuckets = buckets.filter(b => b.lastToggledBy === userName);
    const otherUserBuckets = buckets.filter(b => b.lastToggledBy !== userName);
    
    // Table 2 (Other Users' Active Searches) - update via polling
    updateTableSmartly(document.getElementById('otherUsersTableBody'), otherUserBuckets, true);
}

function updateTableSmartly(tbody, buckets, isReadOnly = false) {
    const existingLotNumbers = Array.from(tbody.getElementsByTagName('tr'))
        .map(row => row.getAttribute('data-lot-number'));
    
    // Add/update rows from polling
    buckets.forEach(bucket => {
        let row = tbody.querySelector(`tr[data-lot-number="${bucket.lotNumber}"]`);
        
        if (!row) {
            // Row doesn't exist - add it
            const led_status = bucket.led_status ?? 0;
            const status_badge = led_status == 1 ? '<span class="status-badge status-searching">Searching...</span>' : '<span class="status-badge status-idle">Idle</span>';
            const toggle_icon = led_status == 1 ? 'fa-toggle-on btn-found' : 'fa-toggle-off btn-locate';
            const input_date = bucket.inputDateTime ? new Date(bucket.inputDateTime).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'N/A';
            
            const newRow = document.createElement('tr');
            newRow.setAttribute('data-lot-number', bucket.lotNumber);
            newRow.setAttribute('data-toggled-by', bucket.lastToggledBy ?? 'Unknown');
            newRow.innerHTML = `
                <td class="bucket-id">${bucket.productionTag}</td>
                <td class="item-lot">${bucket.lotNumber}</td>
                <td class="rack-slot">${bucket.location ?? 'N/A'}</td>
                <td>${status_badge}</td>
                <td class="last-toggled-by">${input_date}</td>
                <td>${isReadOnly ? `<span style="text-align: center; font-weight: 500; color: #666;">${bucket.lastToggledBy ?? 'Unknown'}</span>` : `<div class="action-buttons"><button class="btn-${led_status == 1 ? 'found' : 'locate'}" onclick="toggleBucketStatus('${bucket.productionTag}', ${led_status == 1 ? 0 : 1})" title="${led_status == 1 ? 'Click to mark as found' : 'Click to search'}"><i class="fas ${toggle_icon}"></i></button></div>`}</td>
            `;
            tbody.appendChild(newRow);
        } else {
            // Row exists - update status badge only
            const led_status = bucket.led_status ?? 0;
            const status_badge = row.querySelector('.status-badge');
            if (status_badge) {
                if (led_status == 1) {
                    status_badge.className = 'status-badge status-searching';
                    status_badge.textContent = 'Searching...';
                } else {
                    status_badge.className = 'status-badge status-idle';
                    status_badge.textContent = 'Idle';
                }
            }
            // Update data-toggled-by attribute
            row.setAttribute('data-toggled-by', bucket.lastToggledBy ?? 'Unknown');
        }
    });
    
    // Remove rows that are no longer in polling response (status became 0)
    // Use Set for O(n) performance instead of O(n²) with find()
    const bucketLotNumbers = new Set(buckets.map(b => b.lotNumber));
    Array.from(tbody.getElementsByTagName('tr')).forEach(row => {
        const lotNumber = row.getAttribute('data-lot-number');
        if (!bucketLotNumbers.has(lotNumber)) {
            row.remove();
        }
    });
    
    // Show/hide the other users section based on remaining rows 
    if (isReadOnly) {
        const section = document.getElementById('otherUsersSection');
        if (section) {
            section.style.display = tbody.getElementsByTagName('tr').length > 0 ? 'block' : 'none';
        }
    }
}

function pollTableStatus() {
    // Get current buckets displayed in BOTH tables
    const tbody1 = document.getElementById('bucketsTableBody');
    const tbody2 = document.getElementById('otherUsersTableBody');
    const rows1 = tbody1.getElementsByTagName('tr');
    const rows2 = tbody2.getElementsByTagName('tr');
    
    // Only poll if either table has data
    if (rows1.length === 0 && rows2.length === 0) {
        stopStatusPolling();
        return;
    }
    
    // Collect lot numbers to check status from both tables
    let lotNumbersToCheck = [];
    Array.from(rows1).forEach(row => {
        const lotNumber = row.getAttribute('data-lot-number');
        if (lotNumber) {
            lotNumbersToCheck.push(lotNumber);
        }
    });
    Array.from(rows2).forEach(row => {
        const lotNumber = row.getAttribute('data-lot-number');
        if (lotNumber) {
            lotNumbersToCheck.push(lotNumber);
        }
    });
    
    if (lotNumbersToCheck.length === 0) {
        stopStatusPolling();
        return;
    }
    
    // Fetch current status of all buckets in both tables
    $.ajax({
        type: 'POST',
        url: 'fetch_buckets.php',
        data: {
            check_status: JSON.stringify(lotNumbersToCheck),
            ajax: 1
        },
        dataType: 'json',
        success: function(statusData) {
            // statusData is array like: [{lotNumber, led_status}, ...]
            if (!statusData || statusData.length === 0) return;
            
            updateStatusInTables(statusData, tbody1, tbody2);
        },
        error: function(xhr, status, error) {
            console.error('Status polling error:', error);
            // Continue polling even on error
        }
    });
}

function updateStatusInTables(statusData, tbody1, tbody2) {
    // Update TABLE 1 based on status changes
    statusData.forEach(item => {
        const row = tbody1.querySelector(`tr[data-lot-number="${item.lotNumber}"]`);
        
        if (row) {
            if (item.led_status == 0) {
                // Bucket is now idle - remove from table
                row.remove();
            } else {
                // Bucket is still active - update status badge
                const statusBadge = row.querySelector('.status-badge');
                if (statusBadge) {
                    if (item.led_status == 1) {
                        statusBadge.className = 'status-badge status-searching';
                        statusBadge.textContent = 'Searching...';
                    }
                }
            }
        }
    });
    
    // Update TABLE 2 based on status changes
    statusData.forEach(item => {
        const row = tbody2.querySelector(`tr[data-lot-number="${item.lotNumber}"]`);
        
        if (row) {
            if (item.led_status == 0) {
                // Bucket is now idle - remove from table
                row.remove();
            } else {
                // Bucket is still active - update status badge
                const statusBadge = row.querySelector('.status-badge');
                if (statusBadge) {
                    if (item.led_status == 1) {
                        statusBadge.className = 'status-badge status-searching';
                        statusBadge.textContent = 'Searching...';
                    }
                }
            }
        }
    });
    
    // If no rows left in either table, stop polling
    if (tbody1.getElementsByTagName('tr').length === 0 && tbody2.getElementsByTagName('tr').length === 0) {
        stopStatusPolling();
    }
    
    // Hide other users section if tbody2 is empty
    const section = document.getElementById('otherUsersSection');
    if (section) {
        section.style.display = tbody2.getElementsByTagName('tr').length > 0 ? 'block' : 'none';
    }
}
