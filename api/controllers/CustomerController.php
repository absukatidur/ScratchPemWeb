<?php
// CustomerController — CRUD /api/customers[/:id]

function handleCustomers($db, $method, $id, $input) {
    if ($method === 'GET' && !$id) {
        jsonOut($db->query("SELECT * FROM customers ORDER BY id")->fetch_all(MYSQLI_ASSOC));
    }

    elseif ($method === 'GET' && $id) {
        $stmt = $db->prepare("SELECT * FROM customers WHERE id=?");
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $r = $stmt->get_result()->fetch_assoc();
        $r ? jsonOut($r) : jsonOut(['error' => 'Not found'], 404);
    }

    elseif ($method === 'POST') {
        $nid = nextId($db, 'customers', 'C');
        $stmt = $db->prepare("INSERT INTO customers (id,name,email,wa,ktp,room,emergency1,emergency2) VALUES (?,?,?,?,?,?,?,?)");
        $em = $input['emergency1'] ?? '';
        $em2 = $input['emergency2'] ?? '';
        $rm = $input['room'] ?? '';
        $stmt->bind_param('ssssssss', $nid, $input['name'], $input['email'], $input['wa'], $input['ktp'], $rm, $em, $em2);
        $stmt->execute();
        addLog($db, 'Customer ditambah', "{$input['name']} terdaftar ($nid)", 'customer');
        jsonOut(['success' => true, 'id' => $nid], 201);
    }

    elseif ($method === 'PUT' && $id) {
        $sets = []; $types = ''; $vals = [];
        foreach (['name','email','wa','ktp','room','emergency1','emergency2'] as $f) {
            if (isset($input[$f])) { $sets[] = "$f=?"; $types .= 's'; $vals[] = $input[$f]; }
        }
        if (empty($sets)) jsonOut(['error' => 'No fields'], 400);
        $types .= 's'; $vals[] = $id;
        $stmt = $db->prepare("UPDATE customers SET " . implode(',', $sets) . " WHERE id=?");
        $stmt->bind_param($types, ...$vals);
        $stmt->execute();
        addLog($db, 'Customer diperbarui', "$id diperbarui", 'customer');
        jsonOut(['success' => true]);
    }

    elseif ($method === 'DELETE' && $id) {
        $db->query("DELETE FROM customers WHERE id='$id'");
        addLog($db, 'Customer dihapus', "$id dihapus", 'customer');
        jsonOut(['success' => true]);
    }
}
