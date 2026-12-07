<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

require_once __DIR__ . '/team.php';

function reply(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function field(array $data, string $name, int $max): string {
    $value = $data[$name] ?? '';
    if (!is_string($value) || !preg_match('/^.{0,' . $max . '}$/usD', $value)) {
        reply(422, ['error' => 'fields']);
    }
    // Keep each submitted value on its own line in the administrator's message.
    return trim(preg_replace('/[\p{C}\s]+/u', ' ', $value));
}

function price(int $value): string {
    return number_format($value, 0, '.', ' ') . ' ₸';
}

$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    reply(405, ['error' => 'method']);
}
$private = dirname(__DIR__, 2) . '/minibar-private';
$configFile = $private . '/telegram.json';
$config = is_readable($configFile) ? json_decode(file_get_contents($configFile), true) : null;
$token = $config['bot_token'] ?? '';
$rates = json_decode((string) @file_get_contents(__DIR__ . '/rates.json'), true);
$ready = is_string($token) && preg_match('/^\d+:[A-Za-z0-9_-]{30,}$/D', $token)
    && !empty($rates['packages'])
    && is_writable($private) && extension_loaded('curl') && extension_loaded('pdo_sqlite');
try {
    if ($ready) {
        $db = teamDatabase($private, $config);
        $ready = (bool) $db->query('SELECT 1 FROM subscribers WHERE active = 1 LIMIT 1')->fetchColumn();
    }
} catch (Throwable $error) {
    $ready = false;
}
if ($method === 'GET') {
    reply(200, ['ready' => (bool) $ready]);
}
if (!$ready) {
    reply(503, ['error' => 'unavailable']);
}
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://minibar.kz') {
    reply(403, ['error' => 'origin']);
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    reply(415, ['error' => 'content_type']);
}
$raw = file_get_contents('php://input', false, null, 0, 8193);
if (strlen($raw) > 8192) {
    reply(413, ['error' => 'size']);
}
$data = json_decode($raw, true);
if (!is_array($data)) {
    reply(422, ['error' => 'fields']);
}
$phone = field($data, 'phone', 32);
$digits = preg_replace('/\D/', '', $phone);
$date = field($data, 'date', 10);
$day = DateTimeImmutable::createFromFormat('!Y-m-d', $date, new DateTimeZone('Asia/Almaty'));
$today = new DateTimeImmutable('today', new DateTimeZone('Asia/Almaty'));
if (!preg_match('/^\+?[0-9() -]+$/D', $phone) || !preg_match('/^\d{10,15}$/D', $digits)
    || !$day || $day->format('Y-m-d') !== $date || $day < $today) {
    reply(422, ['error' => 'fields']);
}
$id = field($data, 'package', 16);
$packages = array_column($rates['packages'], null, 'id');
$promo = $data['promo'] ?? false;
$guests = field($data, 'guests', 7);
if (($id !== '' && !isset($packages[$id])) || !is_bool($promo)
    || ($guests !== '' && !preg_match('/^[1-9]\d{0,6}$/D', $guests))) {
    reply(422, ['error' => 'fields']);
}
$lines = ['Новая заявка · MINI BAR', 'Телефон: ' . $phone, 'Дата: ' . $day->format('d.m.Y')];
if ($id === '') {
    $lines[] = 'Пакет: клиент просит помочь с выбором';
} else {
    $pack = $packages[$id];
    $lines[] = 'Пакет: ' . $pack['name'] . ' — ' . $pack['liters'] . ' л, ' . $pack['hours'] . ' ч';
    $lines[] = 'Цена по акции: ' . price($pack['priceKzt']);
}
if ($promo) {
    $percent = $rates['birthday']['percent'];
    $lines[] = 'Запрошена скидка ко дню рождения: ' . $percent . '%';
    if ($id !== '') {
        $lines[] = 'Предварительно со скидкой: ' . price((int) round($pack['priceKzt'] * (100 - $percent) / 100));
    }
}
foreach (['Повод' => field($data, 'occasion', 60), 'Гостей' => $guests,
    'Площадка' => field($data, 'place', 220), 'Комментарий' => field($data, 'comment', 1500)] as $label => $value) {
    if ($value !== '') {
        $lines[] = $label . ': ' . $value;
    }
}
$message = implode("\n", $lines);
// Keep only keyed fingerprints and delivery status for retry and rate-limit checks.
$ref = hash_hmac('sha256', $message, $token);
$source = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $token);
try {
    $db->exec('CREATE TABLE IF NOT EXISTS requests (ref TEXT PRIMARY KEY, source TEXT, created INTEGER, state TEXT)');
    $db->exec('CREATE TABLE IF NOT EXISTS deliveries (ref TEXT, chat TEXT, state TEXT, PRIMARY KEY (ref, chat))');
    $db->exec('BEGIN IMMEDIATE');
    $now = time();
    $db->prepare('DELETE FROM requests WHERE created < ?')->execute([$now - 600]);
    $db->exec('DELETE FROM deliveries WHERE ref NOT IN (SELECT ref FROM requests)');
    $query = $db->prepare('SELECT state, created FROM requests WHERE ref = ?');
    $query->execute([$ref]);
    $previous = $query->fetch(PDO::FETCH_ASSOC);
    $query->closeCursor();
    if ($previous && ($previous['state'] !== 'failed' || $now - (int) $previous['created'] < 30)) {
        $db->exec('COMMIT');
        if ($previous['state'] === 'sent') {
            reply(200, ['ok' => true]);
        }
        reply(503, ['error' => 'unconfirmed']);
    }
    $count = $db->prepare('SELECT COUNT(*) FROM requests WHERE source = ?');
    $count->execute([$source]);
    $recentCount = (int) $count->fetchColumn();
    $count->closeCursor();
    if (!$previous && $recentCount >= 5) {
        $db->exec('COMMIT');
        reply(429, ['error' => 'limit']);
    }
    $db->prepare("INSERT OR REPLACE INTO requests VALUES (?, ?, ?, 'sending')")->execute([$ref, $source, $now]);
    $db->prepare("INSERT INTO deliveries SELECT ?, chat, 'retry' FROM subscribers
        WHERE active = 1 AND NOT EXISTS (SELECT 1 FROM deliveries WHERE ref = ?)")->execute([$ref, $ref]);
    $waiting = $db->prepare("SELECT d.chat FROM deliveries d JOIN subscribers s ON s.chat = d.chat
        WHERE d.ref = ? AND d.state = 'retry' AND s.active = 1");
    $waiting->execute([$ref]);
    $chats = $waiting->fetchAll(PDO::FETCH_COLUMN);
    $db->exec('COMMIT');

    // Record each recipient separately. Retrying a partial delivery must never
    // send a second copy to a colleague who already received the first one.
    $multi = curl_multi_init();
    curl_multi_setopt($multi, CURLMOPT_MAX_HOST_CONNECTIONS, 8);
    $handles = [];
    foreach ($chats as $chat) {
        $curl = curl_init('https://api.telegram.org/bot' . $token . '/sendMessage');
        curl_setopt_array($curl, [
            CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_TIMEOUT => 10,
            CURLOPT_POSTFIELDS => http_build_query(['chat_id' => $chat, 'text' => $message]),
        ]);
        curl_multi_add_handle($multi, $curl);
        $handles[] = [$chat, $curl];
    }
    do {
        $code = curl_multi_exec($multi, $running);
        if ($running && $code === CURLM_OK && curl_multi_select($multi, 0.5) === -1) usleep(10000);
    } while ($running && $code === CURLM_OK);
    $save = $db->prepare('UPDATE deliveries SET state = ? WHERE ref = ? AND chat = ?');
    foreach ($handles as [$chat, $curl]) {
        $response = json_decode((string) curl_multi_getcontent($curl), true);
        $ok = curl_getinfo($curl, CURLINFO_HTTP_CODE) === 200 && ($response['ok'] ?? false) === true
            && !empty($response['result']['message_id']) && ($response['result']['chat']['type'] ?? '') === 'private'
            && (string) ($response['result']['chat']['id'] ?? '') === (string) $chat;
        $blocked = ($response['error_code'] ?? 0) === 403;
        if ($blocked) $db->prepare('UPDATE subscribers SET active = 0 WHERE chat = ?')->execute([$chat]);
        $state = $ok ? 'sent' : (($response['ok'] ?? null) === false ? 'retry' : 'uncertain');
        $save->execute([$state, $ref, $chat]);
        curl_multi_remove_handle($multi, $curl);
    }
    $summary = $db->prepare("SELECT SUM(d.state = 'sent') AS sent,
        SUM(d.state != 'sent' AND s.active = 1) AS outstanding FROM deliveries d
        JOIN subscribers s ON s.chat = d.chat WHERE d.ref = ?");
    $summary->execute([$ref]);
    $totals = $summary->fetch(PDO::FETCH_ASSOC);
    $summary->closeCursor();
    $sent = (int) $totals['sent'] > 0 && (int) $totals['outstanding'] === 0;
    $db->prepare('UPDATE requests SET state = ? WHERE ref = ?')->execute([$sent ? 'sent' : 'failed', $ref]);
    reply($sent ? 200 : 502, $sent ? ['ok' => true] : ['error' => 'unconfirmed']);
} catch (Throwable $error) {
    reply(503, ['error' => 'unconfirmed']);
}
