<?php
// Fetch Buckets Data from Arktech Database
include '../db_conn.php';

// ===== CHECK STATUS ENDPOINT FOR POLLING =====
if (isset($_POST['check_status'])) {
    $lotNumbers = json_decode($_POST['check_status'], true);
    
    if (!is_array($lotNumbers) || empty($lotNumbers)) {
        echo json_encode([]);
        exit;
    }
    
    // Build query to check current status of given lot numbers
    $placeholders = implode(',', array_fill(0, count($lotNumbers), '?'));
    $query = "
        SELECT 
            lotNumber,
            status AS led_status
        FROM it_bucketLocator_buckets_live
        WHERE lotNumber IN ($placeholders)
    ";
    
    $stmt = $db->prepare($query);
    if (!$stmt) {
        echo json_encode(['error' => 'Prepare failed: ' . $db->error]);
        exit;
    }
    
    // Bind parameters dynamically
    $types = str_repeat('s', count($lotNumbers));
    $stmt->bind_param($types, ...$lotNumbers);
    $stmt->execute();
    
    $result = $stmt->get_result();
    $statuses = array();
    
    while ($row = $result->fetch_assoc()) {
        $statuses[] = [
            'lotNumber' => $row['lotNumber'],
            'led_status' => (int)($row['led_status'] ?? 0)
        ];
    }
    
    $stmt->close();
    $db->close();
    
    echo json_encode($statuses);
    exit;
}

$search_term = isset($_GET['search']) ? "%" . $_GET['search'] . "%" : '';
$active_only = isset($_GET['active_only']) ? 1 : 0;
$test_mode = isset($_GET['test_mode']) && $_GET['test_mode'] == '1' ? 1 : 0;

// FETCH ACTIVE BUCKETS ONLY - START FROM BUCKETS_LIVE TABLE
if ($active_only) {
    $query = "
        SELECT 
            (
                SELECT productionTag
                FROM ppic_lotlist
                WHERE lotNumber = ibl.lotNumber
                LIMIT 1
            ) AS productionTag,
            ibl.lotNumber,
            (
                SELECT location
                FROM system_itemlocation
                WHERE lotNumber = ibl.lotNumber AND locationType = 0
                ORDER BY inputDateTime DESC
                LIMIT 1
            ) AS location,
            (
                SELECT inputDateTime
                FROM system_itemlocation
                WHERE lotNumber = ibl.lotNumber AND locationType = 0
                ORDER BY inputDateTime DESC
                LIMIT 1
            ) AS inputDateTime,
            ibl.status AS led_status,
            ibl.lastToggledBy
        FROM it_bucketLocator_buckets_live ibl
        WHERE ibl.status = 1
        ORDER BY ibl.lotNumber DESC
        LIMIT 30
    ";
    
    $stmt = $db->prepare($query);
    if (!$stmt) {
        echo json_encode(['error' => 'Prepare failed: ' . $db->error]);
        exit;
    }
    $stmt->execute();
} // OPTIMIZED QUERY: Different approach for search vs reset
elseif (empty($search_term)) {
    // RESET: Get latest 30 records from recent dates only
    $query = "
        SELECT 
            ppl.productionTag,
            ppl.lotNumber,
            (
                SELECT location
                FROM system_itemlocation
                WHERE lotNumber = ppl.lotNumber AND locationType = 0
                ORDER BY inputDateTime DESC
                LIMIT 1
            ) AS location,
            (
                SELECT inputDateTime
                FROM system_itemlocation
                WHERE lotNumber = ppl.lotNumber AND locationType = 0
                ORDER BY inputDateTime DESC
                LIMIT 1
            ) AS inputDateTime,
            (
                SELECT status
                FROM it_bucketLocator_buckets_live
                WHERE lotNumber = ppl.lotNumber
                LIMIT 1
            ) AS led_status,
            (
                SELECT lastToggledBy
                FROM it_bucketLocator_buckets_live
                WHERE lotNumber = ppl.lotNumber
                LIMIT 1
            ) AS lastToggledBy
        FROM ppic_lotlist ppl
        WHERE ppl.dateGenerated >= DATE_SUB(NOW(), INTERVAL 90 DAY)
        AND EXISTS (
            SELECT 1
            FROM system_itemlocation
            WHERE lotNumber = ppl.lotNumber AND locationType = 0
            LIMIT 1
        )
        ORDER BY ppl.dateGenerated DESC
        LIMIT 30
    ";
    
    $stmt = $db->prepare($query);
    if (!$stmt) {
        echo json_encode(['error' => 'Prepare failed: ' . $db->error]);
        exit;
    }
    $stmt->execute();
} else {
    // SEARCH: Find specific record by exact match
    if ($test_mode) {
        // TEST MODE: Search from buckets_live only
        $query = "
            SELECT 
                ibl.productionTag,
                ibl.lotNumber,
                ibl.location,
                ibl.lastToggledAt AS inputDateTime,
                ibl.status AS led_status,
                ibl.lastToggledBy
            FROM it_bucketLocator_buckets_live ibl
            WHERE (ibl.lotNumber LIKE ? OR ibl.productionTag LIKE ?)
            ORDER BY ibl.lastToggledAt DESC
            LIMIT 5
        ";
    } else {
        // PRODUCTION MODE: Search from ppic_lotlist
        $query = "
            SELECT 
                ppl.productionTag,
                ppl.lotNumber,
                (
                    SELECT location
                    FROM system_itemlocation
                    WHERE lotNumber = ppl.lotNumber AND locationType = 0
                    ORDER BY inputDateTime DESC
                    LIMIT 1
                ) AS location,
                (
                    SELECT inputDateTime
                    FROM system_itemlocation
                    WHERE lotNumber = ppl.lotNumber AND locationType = 0
                    ORDER BY inputDateTime DESC
                    LIMIT 1
                ) AS inputDateTime,
                (
                    SELECT status
                    FROM it_bucketLocator_buckets_live
                    WHERE lotNumber = ppl.lotNumber
                    LIMIT 1
                ) AS led_status,
                (
                    SELECT lastToggledBy
                    FROM it_bucketLocator_buckets_live
                    WHERE lotNumber = ppl.lotNumber
                    LIMIT 1
                ) AS lastToggledBy
            FROM ppic_lotlist ppl
            WHERE (ppl.lotNumber LIKE ? OR ppl.productionTag LIKE ?)
            AND EXISTS (
                SELECT 1
                FROM system_itemlocation
                WHERE lotNumber = ppl.lotNumber AND locationType = 0
                LIMIT 1
            )
            ORDER BY ppl.dateGenerated DESC
            LIMIT 5
        ";
    }
    
    $stmt = $db->prepare($query);
    if (!$stmt) {
        echo json_encode(['error' => 'Prepare failed: ' . $db->error]);
        exit;
    }
    $stmt->bind_param("ss", $search_term, $search_term);
    $stmt->execute();
}
$result = $stmt->get_result();

$buckets = array();

while ($row = $result->fetch_assoc()) {
    $buckets[] = $row;
}

$stmt->close();
$db->close();

// Return JSON if AJAX request, otherwise return array
if (isset($_GET['ajax'])) {
    echo json_encode($buckets);
}
?>
