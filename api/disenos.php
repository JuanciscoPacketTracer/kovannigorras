<?php
/**
 * Kovanni Gorras — API mínima de diseños.
 *
 * Guarda cada diseño como un archivo JSON en ./data, sin base de datos ni login.
 * El "token" es un identificador aleatorio que el navegador guarda y que hace las
 * veces de llave de la colección: quien tenga el token ve su lista, nadie más.
 *
 * Endpoints (siempre devuelven JSON):
 *   GET  ?action=ping
 *   POST ?action=save     { token, name, cfg, logo? }
 *   GET  ?action=list&token=...
 *   GET  ?action=get&id=...
 *   POST ?action=delete   { token, id }
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$DIR = __DIR__ . '/data';
if (!is_dir($DIR)) {
    @mkdir($DIR, 0775, true);
}
$INDEX = $DIR . '/index.json';

function respond($data, $code = 200)
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail($message, $code = 400)
{
    respond(array('ok' => false, 'error' => $message), $code);
}

function requestBody()
{
    $raw = file_get_contents('php://input');
    $json = json_decode($raw, true);
    if (is_array($json)) {
        return $json;
    }
    return $_POST;
}

function readJson($file, $default)
{
    if (!is_file($file)) {
        return $default;
    }
    $raw = @file_get_contents($file);
    if ($raw === false || $raw === '') {
        return $default;
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : $default;
}

function writeJson($file, $data)
{
    $tmp = $file . '.tmp';
    $ok = @file_put_contents($tmp, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    if ($ok === false) {
        return false;
    }
    return @rename($tmp, $file);
}

function cleanToken($value)
{
    $value = is_string($value) ? trim($value) : '';
    return preg_match('/^[A-Za-z0-9_-]{10,64}$/', $value) ? $value : '';
}

function cleanId($value)
{
    $value = is_string($value) ? trim($value) : '';
    return preg_match('/^[a-f0-9]{12}$/', $value) ? $value : '';
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
$maxPerToken = 200;
$maxLogoChars = 450000; // ~330 KB en base64

if ($action === 'ping') {
    respond(array('ok' => true, 'api' => 1));
}

if ($action === 'save') {
    $body = requestBody();
    $token = cleanToken(isset($body['token']) ? $body['token'] : '');
    if ($token === '') {
        fail('token inválido');
    }
    $cfg = isset($body['cfg']) && is_array($body['cfg']) ? $body['cfg'] : null;
    if ($cfg === null) {
        fail('diseño inválido');
    }
    $name = isset($body['name']) ? trim((string) $body['name']) : 'Diseño';
    if ($name === '') {
        $name = 'Diseño';
    }
    $name = mb_substr($name, 0, 60, 'UTF-8');
    $logo = isset($body['logo']) && is_string($body['logo']) ? $body['logo'] : '';
    if (strlen($logo) > $maxLogoChars) {
        $logo = '';
    }

    $index = readJson($INDEX, array());
    $list = isset($index[$token]) && is_array($index[$token]) ? $index[$token] : array();
    if (count($list) >= $maxPerToken) {
        fail('límite de diseños alcanzado', 409);
    }

    $id = bin2hex(random_bytes(6));
    $item = array(
        'id' => $id,
        'token' => $token,
        'name' => $name,
        'date' => round(microtime(true) * 1000),
        'cfg' => $cfg,
        'logo' => $logo
    );
    if (!writeJson($DIR . '/d_' . $id . '.json', $item)) {
        fail('no se pudo guardar', 500);
    }

    array_unshift($list, array(
        'id' => $id,
        'name' => $name,
        'date' => $item['date'],
        'thumb' => isset($body['thumb']) && is_string($body['thumb']) ? $body['thumb'] : ''
    ));
    $index[$token] = $list;
    writeJson($INDEX, $index);

    respond(array('ok' => true, 'id' => $id));
}

if ($action === 'list') {
    $token = cleanToken(isset($_GET['token']) ? $_GET['token'] : '');
    if ($token === '') {
        fail('token inválido');
    }
    $index = readJson($INDEX, array());
    $list = isset($index[$token]) && is_array($index[$token]) ? $index[$token] : array();
    respond(array('ok' => true, 'items' => $list));
}

if ($action === 'get') {
    $id = cleanId(isset($_GET['id']) ? $_GET['id'] : '');
    if ($id === '') {
        fail('id inválido');
    }
    $item = readJson($DIR . '/d_' . $id . '.json', null);
    if ($item === null) {
        fail('diseño no encontrado', 404);
    }
    respond(array('ok' => true, 'item' => $item));
}

if ($action === 'update') {
    $body = requestBody();
    $token = cleanToken(isset($body['token']) ? $body['token'] : '');
    $id = cleanId(isset($body['id']) ? $body['id'] : '');
    if ($token === '' || $id === '') {
        fail('datos inválidos');
    }
    $item = readJson($DIR . '/d_' . $id . '.json', null);
    if ($item === null) {
        fail('diseño no encontrado', 404);
    }
    if (!isset($item['token']) || $item['token'] !== $token) {
        fail('sin permiso', 403);
    }
    if (isset($body['cfg']) && is_array($body['cfg'])) {
        $item['cfg'] = $body['cfg'];
    }
    if (isset($body['name'])) {
        $name = trim((string) $body['name']);
        if ($name !== '') {
            $item['name'] = mb_substr($name, 0, 60, 'UTF-8');
        }
    }
    if (isset($body['logo']) && is_string($body['logo'])) {
        $item['logo'] = strlen($body['logo']) > $maxLogoChars ? '' : $body['logo'];
    }
    $item['date'] = round(microtime(true) * 1000);
    if (!writeJson($DIR . '/d_' . $id . '.json', $item)) {
        fail('no se pudo actualizar', 500);
    }

    $index = readJson($INDEX, array());
    if (isset($index[$token]) && is_array($index[$token])) {
        foreach ($index[$token] as $i => $row) {
            if (isset($row['id']) && $row['id'] === $id) {
                $index[$token][$i]['name'] = $item['name'];
                $index[$token][$i]['date'] = $item['date'];
                $index[$token][$i]['thumb'] = isset($body['thumb']) && is_string($body['thumb']) ? $body['thumb'] : '';
            }
        }
        writeJson($INDEX, $index);
    }

    respond(array('ok' => true, 'id' => $id));
}

if ($action === 'delete') {
    $body = requestBody();
    $token = cleanToken(isset($body['token']) ? $body['token'] : '');
    $id = cleanId(isset($body['id']) ? $body['id'] : '');
    if ($token === '' || $id === '') {
        fail('datos inválidos');
    }
    $item = readJson($DIR . '/d_' . $id . '.json', null);
    if ($item === null) {
        respond(array('ok' => true));
    }
    if (!isset($item['token']) || $item['token'] !== $token) {
        fail('sin permiso', 403);
    }
    @unlink($DIR . '/d_' . $id . '.json');
    $index = readJson($INDEX, array());
    if (isset($index[$token]) && is_array($index[$token])) {
        $index[$token] = array_values(array_filter($index[$token], function ($row) use ($id) {
            return !isset($row['id']) || $row['id'] !== $id;
        }));
        writeJson($INDEX, $index);
    }
    respond(array('ok' => true));
}

fail('acción desconocida', 404);
