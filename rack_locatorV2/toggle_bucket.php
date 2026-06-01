<?php
// Toggle Bucket Status Handler
include '../db_conn.php';
include '../mqtt_client.php';
include '../config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $productionTag = isset($_POST['productionTag']) ? trim($_POST['productionTag']) : '';
    $lotNumber = isset($_POST['lotNumber']) ? trim($_POST['lotNumber']) : '';
    $status = isset($_POST['status']) ? intval($_POST['status']) : 0;
    $lastToggledBy = isset($_POST['userName']) ? trim($_POST['userName']) : 'UNKNOWN';
    $activeColor = isset($_POST['active_color']) ? trim($_POST['active_color']) : null;
    $test_mode = isset($_POST['test_mode']) && $_POST['test_mode'] == '1' ? 1 : 0;
    
    // If status = 0 (idle), clear active_color. If status = 1 (searching), set active_color
    $colorToSet = ($status === 0) ? null : $activeColor;
    
    if (empty($productionTag) || empty($lotNumber)) {
        echo json_encode(['success' => false, 'error' => 'Production Tag and Lot Number are required']);
        exit;
    }
    
    // Permission check: Prevent starting a search if another user is already searching it
    if ($status === 1) {
        $checkSearchQuery = "SELECT status, lastToggledBy FROM it_bucketLocator_buckets_live WHERE lotNumber = ? LIMIT 1";
        $checkSearchStmt = $db->prepare($checkSearchQuery);
        $checkSearchStmt->bind_param("s", $lotNumber);
        $checkSearchStmt->execute();
        $searchResult = $checkSearchStmt->get_result();
        
        if ($searchResult->num_rows > 0) {
            $currentData = $searchResult->fetch_assoc();
            // If already being searched by someone else, reject
            if ($currentData['status'] == 1 && $currentData['lastToggledBy'] !== $lastToggledBy) {
                echo json_encode(['success' => false, 'error' => 'This bucket is already being searched by ' . $currentData['lastToggledBy']]);
                $checkSearchStmt->close();
                exit;
            }
        }
        $checkSearchStmt->close();
    }
    
    // Get location based on mode
    if ($test_mode) {
        // TEST MODE: Get location ONLY from buckets_live
        $locationQuery = "
            SELECT location
            FROM it_bucketLocator_buckets_live
            WHERE lotNumber = ?
            LIMIT 1
        ";
    } else {
        // PRODUCTION MODE: Get location from system_itemlocation
        $locationQuery = "
            SELECT location
            FROM system_itemlocation
            WHERE lotNumber = ?
            AND locationType = 0
            ORDER BY inputDateTime DESC
            LIMIT 1
        ";
    }
    
    $locStmt = $db->prepare($locationQuery);
    $locStmt->bind_param("s", $lotNumber);
    $locStmt->execute();
    $locResult = $locStmt->get_result();
    $location = ($locResult->num_rows > 0) ? $locResult->fetch_assoc()['location'] : null;
    $locStmt->close();
    
    // UPSERT: Insert if not exists, Update if exists
    $upsertQuery = "
        INSERT INTO it_bucketLocator_buckets_live 
        (productionTag, lotNumber, location, status, active_color, lastToggledAt, lastToggledBy)
        VALUES (?, ?, ?, ?, ?, NOW(), ?)
        ON DUPLICATE KEY UPDATE
            location = VALUES(location),
            status = VALUES(status),
            active_color = VALUES(active_color),
            lastToggledAt = NOW(),
            lastToggledBy = ?
    ";
    
    $upsertStmt = $db->prepare($upsertQuery);
    if (!$upsertStmt) {
        echo json_encode(['success' => false, 'error' => 'Prepare failed: ' . $db->error]);
        exit;
    }
    
    $upsertStmt->bind_param("sssisss", $productionTag, $lotNumber, $location, $status, $colorToSet, $lastToggledBy, $lastToggledBy);
    
    if ($upsertStmt->execute()) {

        $mqttBroker = MQTT_BROKER;  // ← Use constant from config
        $mqttPort = MQTT_PORT;
        $mqttTopic = "bucket/" . $productionTag . "/command";
        
        // Determine color to send
        $colorToSend = ($status === 1) ? $activeColor : "OFF";
        
        $mqttSuccess = false;
        $mqttError = "";
        
        try {
            $client = new SimpleMqttClient($mqttBroker, $mqttPort);
            
            if ($client->connect("php_toggle_bucket" . time() . "_" . uniqid(), MQTT_USERNAME, MQTT_PASSWORD)) {
                if ($client->publish($mqttTopic, $colorToSend)) {
                    $mqttSuccess = true;
                } else {
                    $mqttError = "Failed to publish to MQTT";
                }
                $client->disconnect();
            } else {
                $mqttError = "Failed to connect to MQTT broker";
            }
        } catch (Exception $e) {
            $mqttError = "MQTT Error: " . $e->getMessage();
        }

        // --- UPDATE ARDUINO RACK DISPLAY ---
        try {
            $rackClient = new SimpleMqttClient($mqttBroker, $mqttPort);
            
            if ($rackClient->connect("php_toggle_rack_" . time() . "_" . uniqid(), MQTT_USERNAME, MQTT_PASSWORD)) {
                // Get updated active slots
                $rackResult = $db->query("
                    SELECT location
                    FROM it_bucketLocator_buckets_live
                    WHERE status = 1
                    ORDER BY lastToggledAt DESC
                ");
                
                $activeLocations = [];
                while ($rackRow = $rackResult->fetch_assoc()) {
                    if (!empty($rackRow['location'])) {
                        $activeLocations[] = $rackRow['location'];
                    }
                }
                
                $rackMessage = (count($activeLocations) > 0) ? implode(",", $activeLocations) : "None";
                $rackClient->publish("rack/slots/status", $rackMessage);
                $rackClient->disconnect();
            }
        } catch (Exception $e) {
            // Silently fail - don't break bucket toggle
        }

        echo json_encode([
            'success' => true,
            'message' => 'Status updated successfully',
            'status' => $status,
            'productionTag' => $productionTag,
            'location' => $location,
            'mqttSuccess' => $mqttSuccess,
            'mqttError' => $mqttError
        ]);
    } else {
        echo json_encode(['success' => false, 'error' => 'Upsert failed: ' . $db->error]);
    }
    
    $upsertStmt->close();
    $db->close();
}
?>