<?php
class SimpleMqttClient {
    private $socket;
    private $broker;
    private $port;
    
    public function __construct($broker, $port = 1883) {
        $this->broker = $broker;
        $this->port = $port;
    }
    
    public function connect($clientId = "php_client", $username = null, $password = null, $cleanSession = true) {
        $this->socket = @fsockopen($this->broker, $this->port, $errno, $errstr, 5);
        
        if (!$this->socket) {
            return false;
        }
        
        $packet = $this->buildConnectPacket($clientId, $username, $password, $cleanSession);
        if (!fwrite($this->socket, $packet)) {
            return false;
        }
        
        $response = fread($this->socket, 4);
        return strlen($response) >= 2;
    }
    
    public function publish($topic, $message, $qos = 0) {
        if (!$this->socket) {
            return false;
        }
        
        $packet = $this->buildPublishPacket($topic, $message, $qos);
        return fwrite($this->socket, $packet) > 0;
    }
    
    private function encodeRemainingLength($length) {
        $encoded = "";
        do {
            $byte = $length % 128;
            $length = intval($length / 128);
            if ($length > 0) {
                $byte |= 128;
            }
            $encoded .= chr($byte);
        } while ($length > 0);
        return $encoded;
    }
    
        private function buildConnectPacket($clientId, $username = null, $password = null, $cleanSession) {
        $payload = chr(0x00) . chr(0x04) . "MQTT";
        $payload .= chr(0x04);
    
        $flags = ($cleanSession ? 0x02 : 0x00);
        if ($username) $flags |= 0x80;
        if ($password) $flags |= 0x40;
        
        $payload .= chr($flags);
        $payload .= chr(0x00) . chr(60);
        $payload .= chr(0x00) . chr(strlen($clientId)) . $clientId;
        
        if ($username) {
            $payload .= chr(0x00) . chr(strlen($username)) . $username;
        }
        
        if ($password) {
            $payload .= chr(0x00) . chr(strlen($password)) . $password;
        }
        
        $remainingLength = $this->encodeRemainingLength(strlen($payload));
        $packet = chr(0x10) . $remainingLength . $payload;
        
        return $packet;
    }
    
    private function buildPublishPacket($topic, $message, $qos = 0) {
        $topicLen = strlen($topic);
        $messageLen = strlen($message);
        $payloadLen = 2 + $topicLen + $messageLen;
        $payload = chr(0x00) . chr($topicLen) . $topic . $message;
        $remainingLength = $this->encodeRemainingLength($payloadLen);
        $packet = chr(0x30 | ($qos << 1)) . $remainingLength . $payload;
        return $packet;
    }
    
    public function disconnect() {
        if ($this->socket) {
            fclose($this->socket);
        }
    }
}
?>