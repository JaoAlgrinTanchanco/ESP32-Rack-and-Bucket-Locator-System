<?php   
$servername = "localhost";
$username = "root";
$password = "arktechdb";
$dbname = "arktechdatabase";

// Create connection
$db = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($db->connect_error) {
    echo ("Connection failed: " . $db->connect_error);
} else {
    //echo "Connected successfully";
}
?>