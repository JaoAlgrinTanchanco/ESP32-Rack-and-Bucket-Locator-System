<?php
session_start();
include '../db_conn.php';

if (isset($_GET['idNumber'])) {
    $_SESSION['idNumber'] = $_GET['idNumber'];
}
include $_SERVER['DOCUMENT_ROOT'] . "/version.php";
$path = $_SERVER['DOCUMENT_ROOT'] . "/" . v . "/Common Data/";
set_include_path($path);

include('PHP Modules/raymond_templatefunctions.php');
include('PHP Modules/anthony_retrieveText.php');
include('PHP Modules/mysqliConnection.php');
 
$title = displayText('227', 'utf8', 0, 1, 1);
$header = new ResponsiveHeader("227");
$header->displayHeader($title, 0, 0, null, 1, null, null, 0, 1);

$employeeName = isset($_SESSION['full_name']) ? $_SESSION['full_name'] : 'Employee';
$userName = isset($_SESSION['userName']) ? $_SESSION['userName'] : 'Unknown';
$employeeColor = isset($_SESSION['user_color']) ? $_SESSION['user_color'] : 'WHITE';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rack & Bucket Locator V2 - Dashboard</title>

    <link href="/V4/Others/Wendel/Common Templates/css/iziModal/iziModal.min.css" rel="stylesheet">
    <script src="/V4/Others/Wendel/Common Templates/js/izimodal/iziModal.min.js"></script>

    <!-- Bootstrap CSS -->
    <link href="../css/bootstrap.min.css" rel="stylesheet">
    
    <!-- Font Awesome Icons -->
    <link href="../css/all.min.css" rel="stylesheet" >

    <!-- Bootstrap 5.3.1 JS Bundle -->
    <script src="../js/bootstrap.bundle.min.js"></script>

    <!-- Rack Locator V2 CSS -->
    <link href="../styles/rack_locatorV2.css" rel="stylesheet">
</head>

<body>
    <!-- NAVBAR -->
    <nav class="navbar">
        <div class="navbar-brand">
            <img src="../images/logo.jpg" alt="Arktech Philippines, INC." class="navbar-logo">
            <div class="brand-text">
                <div class="company-name">Arktech Philippines, INC.</div>
                <div class="system-name">Rack & Bucket Locator V2</div>
            </div>
        </div>
        <div class="navbar-center">
            <div class="welcome-text">
                Welcome, <strong id="employeeName"><?= htmlspecialchars($employeeName) ?></strong>
                <span id="colorIndicator" style="display: inline-flex; align-items: center; gap: 6px; margin-left: 12px; padding: 4px 8px; border-radius: 12px; background-color: rgba(0,0,0,0.05);">
                    <span style="width: 12px; height: 12px; border-radius: 50%; display: inline-block;" id="colorDot"></span>
                    <span id="colorLabel" style="font-size: 12px; font-weight: 500;"></span>
                </span>
            </div>
        </div>
        <div style="display: flex; gap: 10px; align-items: center;">

            <!-- Removed the Warehouses Button to Transition to the V2 Dashboard  
            <button class="navbar-btn" onclick="backToWarehouses()">
                <i class="fas fa-home"></i> Back to Warehouses
            </button>
            -->

            <button class="logout-btn" onclick="logout()">
                <i class="fas fa-sign-out-alt"></i> Logout
            </button>
        </div>
    </nav>

    <!-- MAIN CONTENT -->
    <div class="main-content">

        <!-- HEADER WITH TITLE -->
        <div style="margin-bottom: 30px;">
            <h1 class="page-title" id="warehouseTitle">List of Items</h1>
        </div>

        <!-- SEARCH FILTERS SECTION -->
        <div class="search-filters-wrapper">
            <!-- MULTI SEARCH -->
            <div class="search-filter-section">
                <div class="search-filter-content">
                    <label for="multiSearchInput" class="rack-filter-label">Multi Search (Multiple pTags):</label>
                    <div class="search-filter-controls" style="align-items: flex-start;">
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            <!-- Tags Display Area -->
                            <div id="tagsContainer" style="display: flex; flex-wrap: wrap; gap: 8px; min-height: 32px; padding: 8px; background: #f8f9fa; border-radius: 6px; border: 1px solid #ddd; align-items: center; flex: 0 10 42px;">
                                <input 
                                    type="text" 
                                    id="multiSearchInput" 
                                    class="rack-filter-dropdown" 
                                    placeholder="Type PTAG and press Enter..."
                                    onkeypress="if(event.key === 'Enter') addTagToMultiSearch()"
                                    style="flex: 1; min-width: 200px; border: none; background: transparent; padding: 6px 0; text-align: center;"
                                >
                            </div>
                            <!-- Error Message Area -->
                            <div id="multiSearchError" style="color: #dc3545; font-size: 13px; display: none; padding: 8px; background: #f8d7da; border-radius: 4px; border-left: 3px solid #dc3545;"></div>
                        </div>
                        <button class="btn-search" onclick="searchMultiItems()" title="Search multiple items">
                            <i class="fas fa-search"></i> Search
                        </button>
                    </div>
                </div>
            </div>

            <!-- RESET BUTTON -->
            <div class="reset-button-section">
                <button class="btn-reset" onclick="resetAll()" title="Reset all searches and clear table">
                    <i class="fas fa-redo"></i> Reset All
                </button> 
            </div>
        </div>

        <!-- RACKS CONTAINER -->
        <div id="racksContainer">
        <!-- TABLE 1: MY SEARCH RESULTS -->
        <div class="rack-section rack-section-mine" id="mySearchSection">
            <h3 style="margin-bottom: 15px; color: #4c5f8f; font-weight: 600;">My Search Results</h3>
            <div class="rack-table-container">
                <table class="table rack-table rack-table-mine">
                    <thead>
                        <tr>
                            <th>PTAG</th>
                            <th>Item Lot</th>
                            <th>Location</th>
                            <th>Status</th>
                            <th>Last Updated</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody id="bucketsTableBody">
                        <!-- Empty on initial load - populated via JavaScript -->
                    </tbody>
                </table>
            </div>
        </div>

        <!-- TABLE 2: OTHER USERS' ACTIVE SEARCHES -->
        <div class="rack-section rack-section-others" id="otherUsersSection" style="margin-top: 40px;">
            <h3 style="margin-bottom: 15px; color: #138496; font-weight: 600;">Other Users' Active Searches</h3>
            <div class="rack-table-container">
                <table class="table rack-table rack-table-others">
                    <thead>
                        <tr>
                            <th>PTAG</th>
                            <th>Item Lot</th>
                            <th>Location</th>
                            <th>Status</th>
                            <th>Last Updated</th>
                            <th>Searched By</th>
                        </tr>
                    </thead>
                    <tbody id="otherUsersTableBody">
                        <!-- Empty on initial load - populated via JavaScript -->
                    </tbody>
                </table>
            </div>
        </div>
        </div>

    </div>

    <!-- Search Conflict Notification Modal (iziModal) -->
    <div id="notificationModal">
        <p id="notificationMessage" style="color: #555; font-size: 15px; margin-bottom: 25px; text-align: center;"></p>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
            <button id="closeNotificationBtn" style="padding: 10px 32px; background: #667eea;; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; transition: all 0.3s ease; text-transform: uppercase; letter-spacing: 0.5px;">OK</button>
        </div>
    </div>

    <!-- Reset Confirmation Modal (iziModal) -->
    <div id="resetConfirmModal">
        <p style="color: #666; font-size: 15px; margin-bottom: 25px;">Are you sure you want to reset all your searches? This will remove all your currently active search results and cannot be undone.</p>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
            <button id="cancelResetBtn" style="padding: 10px 22px; border: 1px solid #ddd; background: #f8f9fa; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; color: #333; transition: all 0.3s ease; text-transform: uppercase; letter-spacing: 0.5px;">Cancel</button>
            <button id="confirmResetBtn" style="padding: 10px 22px; background: #5a6268; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; transition: all 0.3s ease; text-transform: uppercase; letter-spacing: 0.5px;">Reset All</button>
        </div>
    </div>

    <!-- Logout Confirmation Modal (iziModal) -->
    <div id="logoutModal">
        <p style="color: #666; font-size: 15px; margin-bottom: 25px;">Are you sure you want to logout? This will end your current session.</p>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
            <button id="cancelLogoutBtn" style="padding: 10px 22px; border: 1px solid #ddd; background: #f8f9fa; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; color: #333; transition: all 0.3s ease; text-transform: uppercase; letter-spacing: 0.5px;">Cancel</button>
            <button id="confirmLogoutBtn" style="padding: 10px 22px; background: #ff6b6b; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; transition: all 0.3s ease; text-transform: uppercase; letter-spacing: 0.5px;">Logout</button>
        </div>
    </div>

    <!-- Search Required Modal (iziModal) 
    <div id="searchRequiredModal">
        <p style="color: #555; font-size: 15px; margin-bottom: 25px; text-align: center;">Please enter a Production Tag (PTAG) to search and filter items.</p>
        <div style="display: flex; gap: 12px; justify-content: center;">
            <button id="closeSearchModal" style="padding: 10px 32px; background: #FF9800; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; transition: all 0.3s ease; text-transform: uppercase; letter-spacing: 0.5px;">Understood</button>
        </div>
    </div>
    -->

    <!-- Loading Modal (iziModal) -->
    <div id="loadingModal">
        <p style="color: #555; font-size: 15px; margin-bottom: 25px; text-align: center;">
            <i class="fas fa-spinner fa-spin" style="color: #667eea; font-size: 32px; margin-bottom: 15px; display: block;"></i>
            Searching database... Please wait.
        </p>
    </div>

    <!-- Reset Modal (iziModal) -->
    <div id="resetModal">
        <p style="color: #555; font-size: 15px; margin-bottom: 25px; text-align: center;">
            <i class="fas fa-spinner fa-spin" style="color: #667eea; font-size: 32px; margin-bottom: 15px; display: block;"></i>
            Reset in progress... Please wait.
        </p>
    </div>

    <!-- Logout Loading Modal (iziModal) -->
    <div id="logoutLoadingModal">
        <p style="color: #555; font-size: 15px; margin-bottom: 25px; text-align: center;">
            <i class="fas fa-spinner fa-spin" style="color: #ff6b6b; font-size: 32px; margin-bottom: 15px; display: block;"></i>
            Logging out... Please wait.
        </p>
    </div>

     <!-- Pass PHP data to JavaScript -->
    <script>
        window.employeeNameData = '<?= $employeeName ?>';
        window.userNameData = '<?= $userName ?>';
        window.employeeColorData = '<?= $employeeColor ?>';
        window.testMode = <?= isset($_GET['test_mode']) ? '1' : '0' ?>;
    </script>

   <!-- English to Japanese Translation -->
    <script src="js/rack_locatorV2_translation.js"></script>

     <!-- Load rack locator V2 script -->
    <script src="js/polling.js"></script>
    <script src="js/rack_locatorV2.js"></script>

</body>
</html>
