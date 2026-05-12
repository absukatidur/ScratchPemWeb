<?php
// LogController — GET /api/logs

function handleLogs($db, $method, $id, $input) {
    if ($method !== 'GET') { jsonOut(['error' => 'Method not allowed'], 405); }

    jsonOut($db->query("SELECT * FROM logs ORDER BY time DESC LIMIT 100")->fetch_all(MYSQLI_ASSOC));
}
