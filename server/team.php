<?php
declare(strict_types=1);

function teamDatabase(string $private, array $config): PDO {
    $db = new PDO('sqlite:' . $private . '/inquiry-state.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout = 2500');
    $db->exec('CREATE TABLE IF NOT EXISTS subscribers (chat TEXT PRIMARY KEY, active INTEGER NOT NULL, last_update INTEGER DEFAULT 0)');
    // Preserve the existing recipient. An explicit /stop always overrides this migration.
    $legacy = (string) ($config['admin_chat_id'] ?? '');
    if (preg_match('/^[1-9]\d{0,15}$/D', $legacy)) {
        $db->prepare('INSERT OR IGNORE INTO subscribers (chat, active) VALUES (?, 1)')->execute([$legacy]);
    }
    return $db;
}

function teamCommand(PDO $db, array $update, string $inviteHash): ?array {
    $message = $update['message'] ?? [];
    $id = $message['chat']['id'] ?? null;
    $sequence = $update['update_id'] ?? null;
    if (!is_int($id) || $id <= 0 || ($message['chat']['type'] ?? '') !== 'private'
        || ($message['from']['id'] ?? null) !== $id || ($message['from']['is_bot'] ?? true)
        || !is_int($sequence) || !is_string($message['text'] ?? null)) return null;
    $command = trim($message['text']);
    if (!preg_match('~^/(start|stop)(?: ([a-zA-Z0-9_-]{1,64}))?$~D', $command, $parts)) return null;
    $db->exec('BEGIN IMMEDIATE');
    $read = $db->prepare('SELECT active, last_update FROM subscribers WHERE chat = ?');
    $read->execute([(string) $id]);
    $old = $read->fetch(PDO::FETCH_ASSOC);
    $read->closeCursor();
    $active = $old && (bool) $old['active'];
    $invited = isset($parts[2]) && hash_equals($inviteHash, hash('sha256', $parts[2]));
    $stop = $parts[1] === 'stop';
    // Telegram may choose a fresh update ID after a week idle. Use message IDs
    // within each private conversation to order retries and later commands.
    $messageId = $message['message_id'] ?? null;
    if (!is_int($messageId) || $messageId < 1 || ($old && $messageId <= (int) $old['last_update'])) {
        $db->exec('COMMIT');
        return null;
    }
    if ($invited || $old) {
        $active = !$stop && ($active || $invited);
        $save = $db->prepare('INSERT OR REPLACE INTO subscribers (chat, active, last_update) VALUES (?, ?, ?)');
        $save->execute([(string) $id, (int) $active, $messageId]);
    }
    $db->exec('COMMIT');
    $text = $active
        ? 'Готово! Все новые заявки с сайта https://minibar.kz/ будут приходить сюда. Чтобы отключить уведомления, отправьте /stop.'
        : ($stop ? 'Уведомления выключены. Для подключения снова откройте приглашение.'
            : 'Это бот для команды MINI BAR. Чтобы получать заявки, откройте закрытую ссылку-приглашение у администратора и нажмите «Старт».');
    return ['method' => 'sendMessage', 'chat_id' => $id, 'text' => $text];
}
