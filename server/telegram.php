<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('Content-Type: application/json');
$private = dirname(__DIR__, 2) . '/minibar-private';
$config = json_decode((string) @file_get_contents($private . '/telegram.json'), true);
$secret = $config['webhook_secret'] ?? '';
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || $secret === '' ||
    !hash_equals($secret, $_SERVER['HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN'] ?? '')) {
    http_response_code(403);
    exit;
}
require_once __DIR__ . '/team.php';
$update = json_decode((string) file_get_contents('php://input', false, null, 0, 65536), true);
try {
    $reply = teamCommand(teamDatabase($private, $config), $update ?? [], $config['owner_start_hash'] ?? '');
    if ($reply) echo json_encode($reply, JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    http_response_code(503);
}
