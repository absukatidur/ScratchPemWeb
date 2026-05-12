<?php
// UserDashboardController — GET /api/user/dashboard

function handleUserDashboard($db, $method, $id, $input) {
    if ($method !== 'GET') jsonOut(['error' => 'Method not allowed'], 405);
    if (empty($_SESSION['customer_id'])) jsonOut(['error' => 'Not a user'], 403);

    $cid = $_SESSION['customer_id'];

    // Get customer info
    $stmt = $db->prepare("SELECT * FROM customers WHERE id = ?");
    $stmt->bind_param('s', $cid);
    $stmt->execute();
    $customer = $stmt->get_result()->fetch_assoc();
    if (!$customer) jsonOut(['error' => 'Customer not found'], 404);

    // Get room info
    $room = null;
    if ($customer['room']) {
        $rs = $db->prepare("SELECT * FROM rooms WHERE id = ?");
        $rs->bind_param('s', $customer['room']);
        $rs->execute();
        $room = $rs->get_result()->fetch_assoc();
    }

    // Get pending orders
    $os = $db->prepare("SELECT * FROM orders WHERE customer = ? AND status = 'pending'");
    $os->bind_param('s', $customer['name']);
    $os->execute();
    $pendingOrders = $os->get_result()->fetch_all(MYSQLI_ASSOC);

    // Get recent orders
    $ao = $db->prepare("SELECT * FROM orders WHERE customer = ? ORDER BY id DESC LIMIT 5");
    $ao->bind_param('s', $customer['name']);
    $ao->execute();
    $recentOrders = $ao->get_result()->fetch_all(MYSQLI_ASSOC);

    // Get user's repairs
    $target = 'Kamar ' . ($customer['room'] ?? '');
    $rp = $db->prepare("SELECT * FROM repairs WHERE target = ? ORDER BY reported DESC LIMIT 5");
    $rp->bind_param('s', $target);
    $rp->execute();
    $repairs = $rp->get_result()->fetch_all(MYSQLI_ASSOC);

    // Get user's requests
    $rq = $db->prepare("SELECT * FROM requests WHERE customer_id = ? ORDER BY created_at DESC");
    $rq->bind_param('s', $cid);
    $rq->execute();
    $requests = $rq->get_result()->fetch_all(MYSQLI_ASSOC);

    jsonOut([
        'customer' => $customer,
        'room' => $room,
        'pendingOrders' => $pendingOrders,
        'recentOrders' => $recentOrders,
        'repairs' => $repairs,
        'requests' => $requests
    ]);
}
