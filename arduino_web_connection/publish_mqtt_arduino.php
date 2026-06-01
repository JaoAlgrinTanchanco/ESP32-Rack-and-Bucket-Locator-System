<?php
include '../db_conn.php';
include '../mqtt_client.php';
include '../config.php';

// --- MAIN CODE ---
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

// --- MQTT CONFIGURATION ---
$mqttBroker = MQTT_BROKER;  // ← Update with your MQTT broker IP
$mqttPort = MQTT_PORT;
$mqttTopic = "rack/slots/status";

// Prepare message
$messageToSend = (count($activeLocations) > 0) ? implode(",", $activeLocations) : "None";

// --- PUBLISH TO MQTT ---
try {
    $client = new SimpleMqttClient($mqttBroker, $mqttPort);
    
    if ($client->connect("php_arduino_rack_" . time(), MQTT_USERNAME, MQTT_PASSWORD)) {
        if ($client->publish($mqttTopic, $messageToSend)) {
            $client->disconnect();
            
            echo json_encode([
                'success' => true,
                'message' => 'Published to Arduino Rack',
                'topic' => $mqttTopic,
                'payload' => $messageToSend
            ]);
            http_response_code(200);
        } else {
            echo json_encode(['success' => false, 'error' => 'Failed to publish message']);
            http_response_code(500);
        }
    } else {
        echo json_encode(['success' => false, 'error' => 'MQTT Connection Failed']);
        http_response_code(500);
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => 'MQTT Error: ' . $e->getMessage()]);
    http_response_code(500);
}

$db->close();
?>