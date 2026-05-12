<?php
// RequestController — CRUD /api/requests[/:id]

function handleRequests($db, $method, $id, $input) {
    $role = $_SESSION['role'] ?? '';
    $cid  = $_SESSION['customer_id'] ?? '';

    // GET — list requests
    if ($method === 'GET' && !$id) {
        if ($role === 'admin') {
            $rows = $db->query("SELECT r.*, c.name as customer_name FROM requests r LEFT JOIN customers c ON r.customer_id = c.id ORDER BY r.created_at DESC")->fetch_all(MYSQLI_ASSOC);
        } else {
            $stmt = $db->prepare("SELECT * FROM requests WHERE customer_id = ? ORDER BY created_at DESC");
            $stmt->bind_param('s', $cid);
            $stmt->execute();
            $rows = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        }
        jsonOut($rows);
    }

    // GET by ID
    elseif ($method === 'GET' && $id) {
        $stmt = $db->prepare("SELECT r.*, c.name as customer_name FROM requests r LEFT JOIN customers c ON r.customer_id = c.id WHERE r.id = ?");
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $r = $stmt->get_result()->fetch_assoc();
        $r ? jsonOut($r) : jsonOut(['error' => 'Not found'], 404);
    }

    // POST — user creates request
    elseif ($method === 'POST') {
        if ($role !== 'user') jsonOut(['error' => 'Only users can create requests'], 403);
        $nid = nextId($db, 'requests', 'REQ-');
        $type = $input['type'] ?? '';
        $detail = json_encode($input['detail'] ?? []);
        $stmt = $db->prepare("INSERT INTO requests (id, customer_id, type, detail) VALUES (?, ?, ?, ?)");
        $stmt->bind_param('ssss', $nid, $cid, $type, $detail);
        $stmt->execute();

        // Get customer name for log
        $cs = $db->prepare("SELECT name FROM customers WHERE id = ?");
        $cs->bind_param('s', $cid);
        $cs->execute();
        $cname = $cs->get_result()->fetch_assoc()['name'] ?? $cid;

        $typeLabel = $type === 'pindah' ? 'Pindah Kamar' : 'Checkout';
        addLog($db, "Pengajuan $typeLabel", "$nid oleh $cname", 'customer');
        jsonOut(['success' => true, 'id' => $nid], 201);
    }

    // PUT — admin approves/rejects
    elseif ($method === 'PUT' && $id) {
        if ($role !== 'admin') jsonOut(['error' => 'Admin only'], 403);
        $status = $input['status'] ?? '';
        $note   = $input['admin_note'] ?? '';

        $stmt = $db->prepare("UPDATE requests SET status=?, admin_note=?, resolved_at=NOW() WHERE id=?");
        $stmt->bind_param('sss', $status, $note, $id);
        $stmt->execute();

        // Auto-execute room transfer if approved pindah
        if ($status === 'approved') {
            $rq = $db->prepare("SELECT * FROM requests WHERE id = ?");
            $rq->bind_param('s', $id);
            $rq->execute();
            $req = $rq->get_result()->fetch_assoc();

            if ($req && $req['type'] === 'pindah') {
                $detail = json_decode($req['detail'], true);
                $toRoom = $detail['toRoom'] ?? '';
                if ($toRoom) {
                    // Get customer info
                    $cs = $db->prepare("SELECT * FROM customers WHERE id = ?");
                    $cs->bind_param('s', $req['customer_id']);
                    $cs->execute();
                    $cust = $cs->get_result()->fetch_assoc();
                    if ($cust) {
                        $fromRoom = $cust['room'];
                        // Free old room
                        $db->query("UPDATE rooms SET status='cleaning', tenant='-', `until`='-' WHERE id='$fromRoom'");
                        // Occupy new room
                        $stmt2 = $db->prepare("UPDATE rooms SET status='occupied', tenant=? WHERE id=?");
                        $stmt2->bind_param('ss', $cust['name'], $toRoom);
                        $stmt2->execute();
                        // Update customer
                        $db->query("UPDATE customers SET room='$toRoom' WHERE id='{$req['customer_id']}'");
                        addLog($db, 'Pindah kamar (disetujui)', "{$cust['name']}: $fromRoom → $toRoom", 'room');
                    }
                }
            }

            if ($req && $req['type'] === 'checkout') {
                $cs = $db->prepare("SELECT * FROM customers WHERE id = ?");
                $cs->bind_param('s', $req['customer_id']);
                $cs->execute();
                $cust = $cs->get_result()->fetch_assoc();
                if ($cust) {
                    addLog($db, 'Checkout disetujui', "{$cust['name']} akan checkout", 'customer');
                }
            }
        }

        addLog($db, 'Request ' . $status, "$id $status" . ($note ? " – $note" : ''), 'customer');
        jsonOut(['success' => true]);
    }

    // DELETE
    elseif ($method === 'DELETE' && $id) {
        $db->query("DELETE FROM requests WHERE id='$id'");
        jsonOut(['success' => true]);
    }
}
