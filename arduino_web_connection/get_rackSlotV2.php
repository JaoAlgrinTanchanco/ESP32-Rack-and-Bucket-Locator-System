<?php
include '../db_conn.php';

// Get all buckets with status = 1 (Searching)
$result = $db->query("
    SELECT location, productionTag
    FROM it_bucketLocator_buckets_live
    WHERE status = 1
    ORDER BY lastToggledAt DESC
");

$activeLocations = [];
while ($row = $result->fetch_assoc()) {
    if (!empty($row['location'])) {
        $activeLocations[] = $row['location'];
    }
}

if (count($activeLocations) > 0) {
    // Returns something like "A01,B05,C12" or with tags like "A01|TAG123,B05|TAG456"
    echo implode(",", $activeLocations);
} else {
    echo "None";
}

$db->close();
?>