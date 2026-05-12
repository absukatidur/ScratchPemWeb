<?php
// FacilityController — CRUD /api/facilities[/:id]

function handleFacilities($db, $method, $id, $input) {
    if ($method === 'GET' && !$id) {
        jsonOut($db->query("SELECT * FROM facilities ORDER BY id")->fetch_all(MYSQLI_ASSOC));
    }

    elseif ($method === 'GET' && $id) {
        $stmt = $db->prepare("SELECT * FROM facilities WHERE id=?");
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $r = $stmt->get_result()->fetch_assoc();
        $r ? jsonOut($r) : jsonOut(['error' => 'Not found'], 404);
    }

    elseif ($method === 'POST') {
        $nid = nextId($db, 'facilities', 'F');
        $stmt = $db->prepare("INSERT INTO facilities (id,name,floor,`desc`,status) VALUES (?,?,?,?,?)");
        $st = $input['status'] ?? 'ok';
        $stmt->bind_param('sssss', $nid, $input['name'], $input['floor'], $input['desc'], $st);
        $stmt->execute();
        addLog($db, 'Fasilitas ditambah', "{$input['name']} ($nid)", 'room');
        jsonOut(['success' => true, 'id' => $nid], 201);
    }

    elseif ($method === 'PUT' && $id) {
        $sets = []; $types = ''; $vals = [];
        foreach (['name'=>'name','floor'=>'floor','desc'=>'`desc`','status'=>'status'] as $f => $col) {
            if (isset($input[$f])) { $sets[] = "$col=?"; $types .= 's'; $vals[] = $input[$f]; }
        }
        if (empty($sets)) jsonOut(['error' => 'No fields'], 400);
        $types .= 's'; $vals[] = $id;
        $stmt = $db->prepare("UPDATE facilities SET " . implode(',', $sets) . " WHERE id=?");
        $stmt->bind_param($types, ...$vals);
        $stmt->execute();
        addLog($db, 'Fasilitas diperbarui', "$id diperbarui", 'room');
        jsonOut(['success' => true]);
    }

    elseif ($method === 'DELETE' && $id) {
        $db->query("DELETE FROM facilities WHERE id='$id'");
        addLog($db, 'Fasilitas dihapus', "$id dihapus", 'room');
        jsonOut(['success' => true]);
    }
}
