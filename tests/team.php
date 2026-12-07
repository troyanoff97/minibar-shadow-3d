<?php
declare(strict_types=1);
require __DIR__ . '/../server/team.php';

$private = sys_get_temp_dir() . '/minibar-test-' . bin2hex(random_bytes(8));
mkdir($private, 0700);
try {
    $db = teamDatabase($private, []);
    $hash = hash('sha256', 'local-example');
    $command = function (int $id, int $sequence, string $text, string $type = 'private') use ($db, $hash) {
        return teamCommand($db, ['update_id' => $sequence, 'message' => [
            'message_id' => $sequence, 'from' => ['id' => $id, 'is_bot' => false],
            'chat' => ['type' => $type, 'id' => $id], 'text' => $text,
        ]], $hash);
    };
    $recipients = fn() => $db->query('SELECT chat FROM subscribers WHERE active = 1 ORDER BY chat')->fetchAll(PDO::FETCH_COLUMN);
    assert($recipients() === []);
    assert(strpos($command(200, 1, '/start')['text'], 'приглашение') !== false);
    assert($command(200, 2, '/start local-example', 'group') === null);
    assert(strpos($command(200, 3, '/invite')['text'], 'https://') === false);
    assert(strpos($command(100, 1, '/start local-example')['text'], '/invite') !== false);
    assert($recipients() === ['100']);
    $command(200, 4, '/start local-example'); // Owner bootstrap is single-use.
    assert($recipients() === ['100']);
    $invite = $command(100, 2, '/invite')['text'];
    assert(preg_match('/start=([a-f0-9]{48})/', $invite, $match) === 1);
    assert($command(100, 3, '/invite')['text'] === $invite);
    $join = '/start ' . $match[1];
    assert(strpos($command(200, 5, $join)['text'], 'будут приходить сюда') !== false);
    assert($command(200, 5, $join) === null);
    $command(300, 1, $join);
    assert($recipients() === ['100', '200', '300']);
    assert(strpos($command(200, 6, '/invite')['text'], 'https://') === false);
    $command(200, 7, '/stop');
    assert($command(200, 5, $join) === null);
    assert($recipients() === ['100', '300']);
    $command(100, 10, '/stop');
    teamDatabase($private, ['admin_chat_id' => '100']);
    assert($recipients() === ['300']);
    $command(200, 8, $join);
    assert($recipients() === ['200', '300']);
    echo "Private team subscription checks passed.\n";
} finally {
    foreach (glob($private . '/*') as $file) unlink($file);
    rmdir($private);
}
