<?php
session_start();
include 'db_conn.php';
include 'mqtt_client.php';
include 'config.php'; 

// Define MQTT configuration
$mqttBroker = MQTT_BROKER;
$mqttPort = MQTT_PORT;
$mqttSuccess = false;
$mqttError = "";

if (isset($_SESSION['employeeId'])) {
    $userId = $_SESSION['employeeId'];
    $userColor = isset($_SESSION['user_color']) ? $_SESSION['user_color'] : null;

    // Get all production tags for buckets this employee activated
    if ($userColor) {
        $getTagsQuery = "SELECT DISTINCT productionTag FROM it_bucketLocator_buckets_live WHERE active_color = ?";
        $getTagsStmt = $db->prepare($getTagsQuery);
        $getTagsStmt->bind_param("s", $userColor);
        $getTagsStmt->execute();
        $result = $getTagsStmt->get_result();
        $productionTags = [];
        
        while ($row = $result->fetch_assoc()) {
            $productionTags[] = $row['productionTag'];
        }
        $getTagsStmt->close();
        
        // Send MQTT OFF to each bucket
        if (!empty($productionTags)) {
            try {
                $client = new SimpleMqttClient($mqttBroker, $mqttPort);
                
                if ($client->connect("php_logout_bucket" . time() . "_" . uniqid(), MQTT_USERNAME, MQTT_PASSWORD)) {
                    foreach ($productionTags as $tag) {
                        $mqttTopic = "bucket/" . $tag . "/command";
                        $client->publish($mqttTopic, "OFF");
                    }
                    $mqttSuccess = true;
                    $client->disconnect();
                } else {
                    $mqttError = "Failed to connect to MQTT broker";
                }
            } catch (Exception $e) {
                $mqttError = "MQTT Error: " . $e->getMessage();
            }
        }

        // --- UPDATE ARDUINO RACK DISPLAY ---
        try {
            $rackClient = new SimpleMqttClient($mqttBroker, $mqttPort);
            
            if ($rackClient->connect("php_logout_rack_" . time() . "_" . uniqid(), MQTT_USERNAME, MQTT_PASSWORD)) {
                // Get remaining active slots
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
            // Silently fail - don't break logout
        }

        // Clear active_color and set status to 0 (Idle) from live table only
        $clearStmtLive = $db->prepare("UPDATE it_bucketLocator_buckets_live SET active_color = NULL, status = 0 WHERE active_color = ?");
        $clearStmtLive->bind_param("s", $userColor);
        $clearStmtLive->execute();
        $clearStmtLive->close();
    }
    
    // Mark employee as logged out and clear their color
    $stmt = $db->prepare("UPDATE it_bucketLocator_sessions SET is_logged_in = 0, session_color = NULL WHERE employeeId = ?");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $stmt->close();
    
    // Clear only Bucket Locator session variables
    unset($_SESSION['employeeId']);
    unset($_SESSION['userName']);
    unset($_SESSION['full_name']);
    unset($_SESSION['user_color']);
}

echo json_encode([
    'success' => true,
    'mqttSuccess' => $mqttSuccess,
    'mqttError' => $mqttError
]);
?>