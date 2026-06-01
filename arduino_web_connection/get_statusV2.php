<?php
include '../db_conn.php';

if (isset($_GET['productionTag'])) {
    $productionTag = $_GET['productionTag'];
    
    // Fetch status AND active_color from it_bucketLocator_buckets_live
    $result = $db->query("
        SELECT status, active_color
        FROM it_bucketLocator_buckets_live
        WHERE productionTag = '$productionTag'
    ");
    
    if ($row = $result->fetch_assoc()) {
        if ($row['status'] == 1 && !empty($row['active_color'])) {
            // Echo the color string: RED, BLUE, GREEN, etc.
            echo $row['active_color']; 
        } else {
            echo "OFF"; 
        }
    } else {
        echo "OFF";
    }
}
?>