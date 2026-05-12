<?php
// PaymentController — POST /api/user/pay/:orderId

function handlePayment($db, $method, $id, $input) {
    if ($method !== 'POST') jsonOut(['error' => 'Method not allowed'], 405);
    if (empty($_SESSION['customer_id'])) jsonOut(['error' => 'Not a user'], 403);
    if (!$id) jsonOut(['error' => 'Order ID required'], 400);

    $cid = $_SESSION['customer_id'];

    // Get customer name
    $cs = $db->prepare("SELECT name FROM customers WHERE id = ?");
    $cs->bind_param('s', $cid);
    $cs->execute();
    $cust = $cs->get_result()->fetch_assoc();
    if (!$cust) jsonOut(['error' => 'Customer not found'], 404);

    // Verify order belongs to this customer
    $stmt = $db->prepare("SELECT * FROM orders WHERE id = ? AND customer = ?");
    $stmt->bind_param('ss', $id, $cust['name']);
    $stmt->execute();
    $order = $stmt->get_result()->fetch_assoc();
    if (!$order) jsonOut(['error' => 'Order not found'], 404);
    if ($order['status'] === 'paid') jsonOut(['error' => 'Already paid'], 400);

    // Mark as paid
    $db->query("UPDATE orders SET status='paid' WHERE id='$id'");

    $payMethod = $input['method'] ?? 'Unknown';
    addLog($db, 'Pembayaran diterima', "$id via $payMethod oleh {$cust['name']}", 'order');

    jsonOut(['success' => true, 'message' => 'Pembayaran berhasil']);
}
