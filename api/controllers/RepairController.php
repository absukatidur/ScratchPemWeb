<?php
// RepairController — CRUD /api/repairs[/:id]

function handleRepairs($db, $method, $id, $input) {
    if ($method === 'GET' && !$id) {
        jsonOut($db->query("SELECT * FROM repairs ORDER BY reported DESC")->fetch_all(MYSQLI_ASSOC));
    }

    elseif ($method === 'GET' && $id) {
        $stmt = $db->prepare("SELECT * FROM repairs WHERE id=?");
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $r = $stmt->get_result()->fetch_assoc();
        $r ? jsonOut($r) : jsonOut(['error' => 'Not found'], 404);
    }

    elseif ($method === 'POST') {
        $nid = nextId($db, 'repairs', 'REP-');
        $today = date('Y-m-d');
        $tech = $input['tech'] ?? '-';
        $stmt = $db->prepare("INSERT INTO repairs (id,target,type,issue,reported,status,tech) VALUES (?,?,?,?,?,'pending',?)");
        $stmt->bind_param('ssssss', $nid, $input['target'], $input['type'], $input['issue'], $today, $tech);
        $stmt->execute();
        addLog($db, 'Laporan perbaikan', "$nid: {$input['issue']} – {$input['target']}", 'repair');
        jsonOut(['success' => true, 'id' => $nid], 201);
    }

    elseif ($method === 'PUT' && $id) {
        $sets = []; $types = ''; $vals = [];
        foreach (['status','tech','issue','target','type'] as $f) {
            if (isset($input[$f])) { $sets[] = "$f=?"; $types .= 's'; $vals[] = $input[$f]; }
        }
        if (empty($sets)) jsonOut(['error' => 'No fields'], 400);
        $types .= 's'; $vals[] = $id;
        $stmt = $db->prepare("UPDATE repairs SET " . implode(',', $sets) . " WHERE id=?");
        $stmt->bind_param($types, ...$vals);
        $stmt->execute();
        addLog($db, 'Perbaikan diperbarui', "$id status: " . ($input['status'] ?? 'updated'), 'repair');
        jsonOut(['success' => true]);
    }

    elseif ($method === 'DELETE' && $id) {
        $db->query("DELETE FROM repairs WHERE id='$id'");
        addLog($db, 'Perbaikan dihapus', "$id dihapus", 'repair');
        jsonOut(['success' => true]);
    }
}
