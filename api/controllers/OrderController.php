<?php
// OrderController — CRUD /api/orders[/:id]

function handleOrders($db, $method, $id, $input) {
    if ($method === 'GET' && !$id) {
        jsonOut($db->query("SELECT * FROM orders ORDER BY id DESC")->fetch_all(MYSQLI_ASSOC));
    }

    elseif ($method === 'GET' && $id) {
        $stmt = $db->prepare("SELECT * FROM orders WHERE id=?");
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $r = $stmt->get_result()->fetch_assoc();
        $r ? jsonOut($r) : jsonOut(['error' => 'Not found'], 404);
    }

    elseif ($method === 'POST') {
        $nid = nextId($db, 'orders', 'ORD-');
        $stmt = $db->prepare("INSERT INTO orders (id,customer,room,type,`start`,`end`,total,status) VALUES (?,?,?,?,?,?,?,'pending')");
        $stmt->bind_param('ssssssi', $nid, $input['customer'], $input['room'], $input['type'], $input['start'], $input['end'], $input['total']);
        $stmt->execute();
        // Mark room occupied
        $stmt2 = $db->prepare("UPDATE rooms SET status='occupied', tenant=?, `until`=? WHERE id=?");
        $stmt2->bind_param('sss', $input['customer'], $input['end'], $input['room']);
        $stmt2->execute();
        addLog($db, 'Order dibuat', "$nid oleh {$input['customer']} – Kamar {$input['room']}", 'order');
        jsonOut(['success' => true, 'id' => $nid], 201);
    }

    elseif ($method === 'PUT' && $id) {
        $sets = []; $types = ''; $vals = [];
        foreach (['status'=>'s','customer'=>'s','room'=>'s','type'=>'s','start'=>'s','end'=>'s','total'=>'i'] as $f => $t) {
            $col = in_array($f, ['start','end']) ? "`$f`" : $f;
            if (isset($input[$f])) { $sets[] = "$col=?"; $types .= $t; $vals[] = $input[$f]; }
        }
        if (empty($sets)) jsonOut(['error' => 'No fields'], 400);
        $types .= 's'; $vals[] = $id;
        $stmt = $db->prepare("UPDATE orders SET " . implode(',', $sets) . " WHERE id=?");
        $stmt->bind_param($types, ...$vals);
        $stmt->execute();
        if (isset($input['status']) && $input['status'] === 'paid') {
            addLog($db, 'Order lunas', "$id lunas", 'order');
        }
        jsonOut(['success' => true]);
    }

    elseif ($method === 'DELETE' && $id) {
        $db->query("DELETE FROM orders WHERE id='$id'");
        addLog($db, 'Order dihapus', "$id dihapus", 'order');
        jsonOut(['success' => true]);
    }
}
