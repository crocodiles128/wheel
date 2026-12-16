<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

function respond(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (
    ($action === 'state' && $method !== 'GET') ||
    (in_array($action, ['draw', 'reset'], true) && $method !== 'POST')
) {
    respond(['error' => 'Método não permitido.'], 405);
}
if (!in_array($action, ['state', 'draw', 'reset'], true)) {
    respond(['error' => 'Ação inválida.'], 400);
}

$path = __DIR__ . '/data/raffle-state.json';
$handle = @fopen($path, 'r+');
if ($handle === false) {
    respond(['error' => 'Não foi possível abrir o estado salvo do sorteio.'], 500);
}
if (!flock($handle, LOCK_EX)) {
    fclose($handle);
    respond(['error' => 'Não foi possível bloquear o estado do sorteio.'], 503);
}

rewind($handle);
$contents = stream_get_contents($handle);
$state = $contents === false ? null : json_decode($contents, true);
if (!is_array($state) || !isset($state['available'], $state['drawn']) || !is_array($state['available']) || !is_array($state['drawn'])) {
    flock($handle, LOCK_UN);
    fclose($handle);
    respond(['error' => 'O estado salvo do sorteio está inválido.'], 500);
}

$seen = [];
foreach ($state['available'] as $number) {
    if (!is_int($number) || $number < 1 || $number > 850 || isset($seen[$number])) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'O conjunto de números disponíveis está inválido.'], 500);
    }
    $seen[$number] = true;
}
foreach ($state['drawn'] as $entry) {
    $number = is_array($entry) ? ($entry['number'] ?? null) : $entry;
    if (!is_int($number) || $number < 1 || $number > 850 || isset($seen[$number])) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'O histórico do sorteio está inválido.'], 500);
    }
    $seen[$number] = true;
}
if (count($seen) !== 850) {
    flock($handle, LOCK_UN);
    fclose($handle);
    respond(['error' => 'O estado salvo não contém exatamente os números de 1 a 850.'], 500);
}

$winner = null;
$saveState = false;
if ($action === 'draw') {
    if (!$state['available']) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'Todos os números já foram sorteados.'], 409);
    }
    $index = random_int(0, count($state['available']) - 1);
    $winner = $state['available'][$index];
    array_splice($state['available'], $index, 1);
    $state['drawn'][] = ['number' => $winner, 'drawnAt' => date('c')];
    $saveState = true;
} elseif ($action === 'reset') {
    $state = ['available' => range(1, 850), 'drawn' => []];
    $saveState = true;
}

if ($saveState) {
    $encoded = json_encode($state, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded === false || !rewind($handle) || !ftruncate($handle, 0)) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'Não foi possível salvar o resultado do sorteio.'], 500);
    }
    $written = fwrite($handle, $encoded);
    if ($written !== strlen($encoded) || !fflush($handle)) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'Não foi possível salvar o resultado do sorteio.'], 500);
    }
}

flock($handle, LOCK_UN);
fclose($handle);
if ($action === 'draw') {
    respond(['winner' => $winner, 'state' => $state]);
}
if ($action === 'reset') {
    respond(['reset' => true, 'state' => $state]);
}
respond(['state' => $state]);
