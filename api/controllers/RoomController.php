<?php
// RoomController — CRUD /api/rooms[/:id]

function handleRooms($db, $method, $id, $input) {
    if ($method === 'GET' && !$id) {
        jsonOut($db->query("SELECT * FROM rooms ORDER BY id")->fetch_all(MYSQLI_ASSOC));
    }

    elseif ($method === 'GET' && $id) {
        $stmt = $db->prepare("SELECT * FROM rooms WHERE id=?");
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $r = $stmt->get_result()->fetch_assoc();
        $r ? jsonOut($r) : jsonOut(['error' => 'Not found'], 404);
    }

    elseif ($method === 'POST') {
        $stmt = $db->prepare("INSERT INTO rooms (id,floor,type,rent,price,status,tenant,`until`,facilities) VALUES (?,?,?,?,?,'empty','-','-',?)");
        $stmt->bind_param('sissss', $input['id'], $input['floor'], $input['type'], $input['rent'], $input['price'], $input['facilities']);
        if ($stmt->execute()) {
            addLog($db, 'Kamar ditambah', "Kamar {$input['id']} ditambahkan", 'room');
            jsonOut(['success' => true, 'id' => $input['id']], 201);
        } else {
            jsonOut(['error' => $stmt->error], 400);
        }
    }

    elseif ($method === 'PUT' && $id) {
        $sets = []; $types = ''; $vals = [];
        foreach (['floor'=>'i','type'=>'s','rent'=>'s','price'=>'i','status'=>'s','tenant'=>'s','until'=>'s','facilities'=>'s'] as $f => $t) {
            $col = $f === 'until' ? '`until`' : $f;
            if (isset($input[$f])) { $sets[] = "$col=?"; $types .= $t; $vals[] = $input[$f]; }
        }
        if (empty($sets)) jsonOut(['error' => 'No fields'], 400);
        $types .= 's'; $vals[] = $id;
        $stmt = $db->prepare("UPDATE rooms SET " . implode(',', $sets) . " WHERE id=?");
        $stmt->bind_param($types, ...$vals);
        $stmt->execute();
        addLog($db, 'Kamar diperbarui', "Kamar $id diperbarui", 'room');
        jsonOut(['success' => true]);
    }

    elseif ($method === 'DELETE' && $id) {
        $db->query("DELETE FROM rooms WHERE id='$id'");
        addLog($db, 'Kamar dihapus', "Kamar $id dihapus", 'room');
        jsonOut(['success' => true]);
    }
}
