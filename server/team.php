<?php
declare(strict_types=1);

function teamDatabase(string $private, array $config): PDO {
    $db = new PDO('sqlite:' . $private . '/inquiry-state.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout = 2500');
    $db->exec('CREATE TABLE IF NOT EXISTS subscribers (chat TEXT PRIMARY KEY, active INTEGER NOT NULL, last_update INTEGER DEFAULT 0)');
    $db->exec('CREATE TABLE IF NOT EXISTS team_owner (slot INTEGER PRIMARY KEY CHECK(slot = 1), chat TEXT NOT NULL, invite TEXT)');
    // Preserve the existing recipient. An explicit /stop always overrides this migration.
    $legacy = (string) ($config['admin_chat_id'] ?? '');
    if (preg_match('/^[1-9]\d{0,15}$/D', $legacy)) {
        $db->prepare('INSERT OR IGNORE INTO team_owner (slot, chat) VALUES (1, ?)')->execute([$legacy]);
        $db->prepare('INSERT OR IGNORE INTO subscribers (chat, active) VALUES (?, 1)')->execute([$legacy]);
    }
    return $db;
}

function teamCommand(PDO $db, array $update, string $ownerHash): ?array {
    $message = $update['message'] ?? [];
    $id = $message['chat']['id'] ?? null;
    $sequence = $update['update_id'] ?? null;
    if (!is_int($id) || $id <= 0 || ($message['chat']['type'] ?? '') !== 'private'
        || ($message['from']['id'] ?? null) !== $id || ($message['from']['is_bot'] ?? true)
        || !is_int($sequence) || !is_string($message['text'] ?? null)) return null;
    $command = trim($message['text']);
    if (!preg_match('~^/(start|stop|invite)(?: ([a-zA-Z0-9_-]{1,64}))?$~D', $command, $parts)) return null;
    $db->exec('BEGIN IMMEDIATE');
    $read = $db->prepare('SELECT active, last_update FROM subscribers WHERE chat = ?');
    $read->execute([(string) $id]);
    $old = $read->fetch(PDO::FETCH_ASSOC);
    $read->closeCursor();
    $active = $old && (bool) $old['active'];
    $stop = $parts[1] === 'stop';
    // Telegram may choose a fresh update ID after a week idle. Use message IDs
    // within each private conversation to order retries and later commands.
    $messageId = $message['message_id'] ?? null;
    if (!is_int($messageId) || $messageId < 1 || ($old && $messageId <= (int) $old['last_update'])) {
        $db->exec('COMMIT');
        return null;
    }
    $owner = $db->query('SELECT chat, invite FROM team_owner WHERE slot = 1')->fetch(PDO::FETCH_ASSOC);
    $key = $parts[2] ?? '';
    if (!$owner && $parts[1] === 'start' && $key !== '' && hash_equals($ownerHash, hash('sha256', $key))) {
        $db->prepare('INSERT INTO team_owner (slot, chat) VALUES (1, ?)')->execute([(string) $id]);
        $owner = ['chat' => (string) $id, 'invite' => null];
    }
    $isOwner = $owner && $owner['chat'] === (string) $id;
    $reply = ['method' => 'sendMessage', 'chat_id' => $id];
    if ($parts[1] === 'invite') {
        if ($isOwner) {
            $invite = $owner['invite'] ?? bin2hex(random_bytes(24));
            if ($owner['invite'] === null) {
                $db->prepare('UPDATE team_owner SET invite = ? WHERE slot = 1')->execute([$invite]);
            }
            $reply['text'] = "Приглашение для сотрудников MINI BAR:\nhttps://t.me/communityminibar_bot?start=" . $invite
                . "\n\nОтправьте его каждому сотруднику лично. Одна ссылка подходит всей команде.";
            $reply['link_preview_options'] = ['is_disabled' => true];
        } else {
            $reply['text'] = 'Приглашение выдаёт только владелец MINI BAR.';
        }
    } else {
        $invited = $isOwner || ($owner && is_string($owner['invite']) && hash_equals($owner['invite'], $key));
        $active = !$stop && ($active || $invited);
        if ($active || $old) {
            $db->prepare('INSERT OR REPLACE INTO subscribers (chat, active, last_update) VALUES (?, ?, ?)')
                ->execute([(string) $id, (int) $active, $messageId]);
        }
        $reply['text'] = $active
            ? 'Готово! Все новые заявки с сайта https://minibar.kz/ будут приходить сюда.'
                . ($isOwner ? ' Чтобы пригласить сотрудников, отправьте /invite.' : '') . ' Для отключения отправьте /stop.'
            : ($stop ? 'Уведомления выключены. Для подключения снова откройте приглашение.'
                : 'Это бот для команды MINI BAR. Чтобы получать заявки, откройте приглашение от владельца и нажмите «Старт».');
    }
    $db->exec('COMMIT');
    return $reply;
}
