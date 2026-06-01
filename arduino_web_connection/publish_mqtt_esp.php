<?php
include '../db_conn.php';
include '../mqtt_client.php'; 
include '../config.php';

// --- MAIN CODE ---
if (isset($_GET['productionTag'])) {
    $productionTag = $_GET['productionTag'];
    
    // Fetch from database
    $result = $db->query("
        SELECT status, active_color
        FROM it_bucketLocator_buckets_live
        WHERE productionTag = '$productionTag'
    ");
    
    if ($row = $result->fetch_assoc()) {
        if ($row['status'] == 1 && !empty($row['active_color'])) {
            $colorCommand = $row['active_color'];
        } else {
            $colorCommand = "OFF";
        }
    } else {
        $colorCommand = "OFF";
    }
    
    // --- PUBLISH TO MQTT ---
    $mqttBroker = MQTT_BROKER;  // Constant from config
    $mqttPort = MQTT_PORT;
    $mqttTopic = "bucket/" . $productionTag . "/command";
    
    try {
        $client = new SimpleMqttClient($mqttBroker, $mqttPort);
        
        if ($client->connect("php_esp_bucket" . time() . "_" . uniqid(), MQTT_USERNAME, MQTT_PASSWORD)) {
            if ($client->publish($mqttTopic, $colorCommand)) {
                $client->disconnect();
                
                echo "✅ Published to: " . $mqttTopic . " | Message: " . $colorCommand;
                http_response_code(200);
            } else {
                echo "❌ Failed to publish message";
                http_response_code(500);
            }
        } else {
            echo "❌ MQTT Connection Failed";
            http_response_code(500);
        }
    } catch (Exception $e) {
        echo "❌ Error: " . $e->getMessage();
        http_response_code(500);
    }
} else {
    echo "❌ No productionTag provided";
    http_response_code(400);
}
?>