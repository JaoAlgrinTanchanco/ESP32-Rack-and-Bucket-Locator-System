<?php
// -- MQTT CONFIG -- //

// 192.168.10.25      // Static IP for Top Management 
// 192.168.20.243     // Static IP for Production
// 192.168.30.203     // Static IP for Canteen
// 255.25.255.0       // Subnet Mask

define('MQTT_BROKER', '192.168.10.25');     // Server IP address of the MQTT broker
define('MQTT_PORT', 1883);
define('MQTT_USERNAME', 'bucket_locator');
define('MQTT_PASSWORD', 'Arktech');
define('DEBUG_MODE', false);
?>