<?php
declare(strict_types=1);
require __DIR__ . '/../server/team.php';

$private = sys_get_temp_dir() . '/minibar-test-' . bin2hex(random_bytes(8));
mkdir($private, 0700);
try {
    $db = teamDatabase($private, ['admin_chat_id' => '100']);
    $hash = hash('sha256', 'local-example');
    $command = function (int $id, int $sequence, string $text, string $type = 'private') use ($db, $hash) {
        return teamCommand($db, ['update_id' => $sequence, 'message' => [
            'message_id' => $sequence, 'from' => ['id' => $id, 'is_bot' => false],
            'chat' => ['type' => $type, 'id' => $id], 'text' => $text,
        ]], $hash);
    };
    $recipients = fn() => $db->query('SELECT chat FROM subscribers WHERE active = 1 ORDER BY chat')->fetchAll(PDO::FETCH_COLUMN);
    assert($recipients() === ['100']);
    assert(strpos($command(200, 1, '/start')['text'], 'приглашение') !== false);
    assert($command(200, 2, '/start local-example', 'group') === null);
    assert($recipients() === ['100']);
    assert(strpos($command(200, 3, '/start local-example')['text'], 'будут приходить сюда') !== false);
    assert($command(200, 3, '/start local-example') === null);
    assert($recipients() === ['100', '200']);
    assert($command(200, 4, '/stop')['chat_id'] === 200);
    assert($command(200, 3, '/start local-example') === null);
    assert($recipients() === ['100']);
    $command(100, 10, '/stop');
    teamDatabase($private, ['admin_chat_id' => '100']);
    assert($recipients() === []);
    $command(200, 5, '/start local-example');
    assert($recipients() === ['200']);
    echo "Private team subscription checks passed.\n";
} finally {
    foreach (glob($private . '/*') as $file) unlink($file);
    rmdir($private);
}
