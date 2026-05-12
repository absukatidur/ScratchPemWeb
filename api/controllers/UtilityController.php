<?php
// UtilityController — POST /api/room-transfer, POST /api/reset

function handleRoomTransfer($db, $method, $id, $input) {
    if ($method !== 'POST') { jsonOut(['error' => 'Method not allowed'], 405); }

    $db->query("UPDATE rooms SET status='cleaning', tenant='-', `until`='-' WHERE id='{$input['fromRoom']}'");

    $stmt = $db->prepare("UPDATE rooms SET status='occupied', tenant=?, `until`=? WHERE id=?");
    $until = $input['newEnd'] ?? '-';
    $stmt->bind_param('sss', $input['tenant'], $until, $input['toRoom']);
    $stmt->execute();

    $db->query("UPDATE customers SET room='{$input['toRoom']}' WHERE name='{$input['tenant']}'");

    $note = $input['note'] ?? '';
    addLog($db, 'Pindah kamar', "{$input['tenant']}: {$input['fromRoom']} → {$input['toRoom']}" . ($note ? " ($note)" : ''), 'room');
    jsonOut(['success' => true]);
}

function handleReset($db, $method, $id, $input) {
    if ($method !== 'POST') { jsonOut(['error' => 'Method not allowed'], 405); }

    $sql = file_get_contents(__DIR__ . '/../../db/database.sql');
    $db->multi_query($sql);
    while ($db->next_result()) {} // flush
    jsonOut(['success' => true]);
}
