<?php
session_start();
include 'db_conn.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $user = $_POST['username'];
    $pass = $_POST['password'];

    // Query 1: Verify credentials from hr_employee table
    $stmt = $db->prepare("SELECT employeeId, firstName, surName, status FROM hr_employee 
                         WHERE userName = ? AND userPassword = ?");
    $stmt->bind_param("ss", $user, $pass);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $row = $result->fetch_assoc();
        $employeeId = $row['employeeId'];

        // Color assignment logic 
        $colors = ['RED', 'BLUE', 'GREEN', 'CYAN', 'PURPLE'];
        
        // Query 2: Find colors currently in use
        $usedResult = $db->query("SELECT session_color FROM it_bucketLocator_sessions WHERE is_logged_in = 1");
        $usedColors = [];
        while ($c = $usedResult->fetch_assoc()) {
            $usedColors[] = $c['session_color'];
        }

        $myColor = 'WHITE';
        foreach ($colors as $color) {
            if (!in_array($color, $usedColors)) {
                $myColor = $color;
                break;
            }
        }

        // Query 3: Insert/Update sessions table
        $sessionStmt = $db->prepare("INSERT INTO it_bucketLocator_sessions 
                                    (employeeId, session_color, is_logged_in, login_time) 
                                    VALUES (?, ?, 1, NOW())
                                    ON DUPLICATE KEY UPDATE 
                                    session_color = VALUES(session_color), is_logged_in = 1, login_time = NOW()");
        $sessionStmt->bind_param("is", $employeeId, $myColor);
        $sessionStmt->execute();

        // Store in PHP Session
        $_SESSION['employeeId'] = $employeeId;
        $_SESSION['userName'] = $user; 
        $_SESSION['full_name'] = $row['firstName'] . " " . $row['surName'];
        $_SESSION['user_color'] = $myColor;

        header("Location: rack_locatorV2/rack_locatorV2.php");
        exit();
    } else {
        header("Location: login.php?error=1");
        exit();
    }
}
?>
 

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rack & Bucket Locator - Login</title>

    <!-- Bootstrap CDN -->
    <link href="css/bootstrap.min.css" rel="stylesheet">
    
    <!-- Font Awesome Icons CDN -->
    <link href="css/all.min.css" rel="stylesheet" >

    <!-- Bootstrap JS Bundle -->
    <script src="js/bootstrap.bundle.min.js"></script>

    <link href="styles/login.css" rel="stylesheet">
</head>

<body>
    <div class="login-container">
        <div class="login-card">
            <div class="logo-placeholder">
                <img src="images/logo.jpg" alt="Arktech Philippines, INC." class="logo-image">
            </div>
            <div class="system-title">Arktech Philippines, INC.</div>
            <div class="system-subtitle">Rack & Bucket Locator</div>

            <form id="loginForm" method="POST" action="login.php">
                <div class="form-group">
                    <label for="employeeID" class="form-label">Employee ID</label>
                    <input 
                        type="text" 
                        class="form-control" 
                        id="employeeID" 
                        name="username"
                        placeholder="Enter your Employee ID"
                        required
                    >
                </div>

                <div class="form-group">
                    <label for="password" class="form-label">Password</label>
                    <input 
                        type="password" 
                        class="form-control" 
                        id="password"
                        name="password"
                        placeholder="Enter your Password"
                        required
                    >
                </div>

                <button type="submit" class="login-btn">
                    <i class="fas fa-sign-in-alt"></i> Login
                </button>
            </form>

            <div class="divider">
                <hr>
            </div>

            <div class="footer-text">
                <i class="fas fa-shield-alt"></i> Secure Employee Access
            </div>
        </div>
    </div>

    <!-- Invalid Credentials Modal -->
    <div class="modal fade" id="invalidCredentialsModal" tabindex="-1" aria-labelledby="invalidCredentialsLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-danger text-white">
                    <h5 class="modal-title" id="invalidCredentialsLabel">
                        <i class="fas fa-exclamation-circle"></i> Invalid Credentials
                    </h5>
                </div>
                <div class="modal-body">
                    <p>The Employee ID or Password you entered is incorrect. Please try again.</p>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-danger" data-bs-dismiss="modal">OK</button>
                </div>
            </div>
        </div>
    </div>
    
    <script>
        // Show Invalid Credentials Modal if login failed
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('error') === '1') {
            const invalidModal = new bootstrap.Modal(document.getElementById('invalidCredentialsModal'));
            invalidModal.show();
        }

        // Handle Login Form Submission
        document.getElementById('loginForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const employeeID = document.getElementById('employeeID').value.trim();
            const password = document.getElementById('password').value.trim();
            
            // Simple validation
            if (employeeID === '' || password === '') {
                alert('Please fill in all fields');
                return;
            }
            
            // Submit to backend
            this.submit();
        });

        // Clear the error parameter from URL when modal is closed
        document.getElementById('invalidCredentialsModal').addEventListener('hidden.bs.modal', function() {
            window.history.replaceState({}, document.title, window.location.pathname);
        });
    </script>
</body>
</html>
