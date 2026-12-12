<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax',
]);
session_start();

function respond(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function requestData(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : $_POST;
}

function requireAdmin(): void
{
    if (empty($_SESSION['admin_id'])) {
        respond(401, ['error' => 'Inicia sesión para continuar.']);
    }
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expectedToken = $_SESSION['csrf_token'] ?? '';
    if (!is_string($token) || $expectedToken === '' || !hash_equals($expectedToken, $token)) {
        respond(403, ['error' => 'La sesión expiró. Recarga la página e inténtalo de nuevo.']);
    }
}

function productRow(array $row): array
{
    return [
        'id' => 'db-' . $row['id'],
        'name' => $row['name'],
        'category' => $row['category'],
        'shape' => $row['shape'],
        'material' => $row['material'],
        'color' => $row['color'],
        'swatch' => $row['swatch'],
        'image' => $row['image_path'],
        'overlay' => $row['overlay_path'],
        'tag' => $row['tag'],
    ];
}

function saveImage(string $field, ?string $currentPath = null): ?string
{
    if (!isset($_FILES[$field]) || $_FILES[$field]['error'] === UPLOAD_ERR_NO_FILE) {
        return $currentPath;
    }
    $file = $_FILES[$field];
    if ($file['error'] !== UPLOAD_ERR_OK || $file['size'] > 5 * 1024 * 1024) {
        respond(422, ['error' => 'Cada imagen debe pesar menos de 5 MB.']);
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!is_string($mime) || !isset($extensions[$mime])) {
        respond(422, ['error' => 'Usa una imagen JPG, PNG o WebP.']);
    }

    $uploadDir = __DIR__ . '/uploads';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
        respond(500, ['error' => 'No se pudo preparar la carpeta de imágenes.']);
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($file['tmp_name'], $uploadDir . '/' . $filename)) {
        respond(500, ['error' => 'No se pudo guardar la imagen.']);
    }
    return '/api/uploads/' . $filename;
}

function cleanupImage(?string $path, PDO $pdo): void
{
    if (!is_string($path) || !preg_match('~^/api/uploads/([a-f0-9]{32}\.(jpg|png|webp))$~', $path, $matches)) {
        return;
    }

    $statement = $pdo->prepare('SELECT COUNT(*) FROM products WHERE image_path = ? OR overlay_path = ?');
    $statement->execute([$path, $path]);
    if ((int)$statement->fetchColumn() !== 0) {
        return;
    }

    $filename = __DIR__ . '/uploads/' . $matches[1];
    if (is_file($filename) && !unlink($filename)) {
        error_log('LUMVEO could not remove unused upload: ' . $matches[1]);
    }
}

function validateProduct(array $data): array
{
    $name = trim((string)($data['name'] ?? ''));
    $category = (string)($data['category'] ?? '');
    $shape = trim((string)($data['shape'] ?? ''));
    $material = trim((string)($data['material'] ?? ''));
    $color = trim((string)($data['color'] ?? ''));
    $swatch = (string)($data['swatch'] ?? 'ink');
    $tag = trim((string)($data['tag'] ?? ''));

    if ($name === '' || mb_strlen($name) > 100 ||
        !in_array($category, ['Ópticos', 'De sol'], true) ||
        $shape === '' || mb_strlen($shape) > 60 ||
        $material === '' || mb_strlen($material) > 60 ||
        $color === '' || mb_strlen($color) > 60 ||
        !in_array($swatch, ['ink', 'gold', 'champagne', 'tortoise'], true) ||
        mb_strlen($tag) > 40) {
        respond(422, ['error' => 'Revisa los datos del modelo e inténtalo de nuevo.']);
    }

    return [$name, $category, $shape, $material, $color, $swatch, $tag === '' ? null : $tag];
}

try {
    $pdo = database();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';

    if ($method === 'GET' && $action === 'products') {
        $rows = $pdo->query('SELECT * FROM products ORDER BY created_at DESC, id DESC')->fetchAll();
        respond(200, array_map('productRow', $rows));
    }

    if ($method === 'GET' && $action === 'session') {
        $needsSetup = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn() === 0;
        if (!empty($_SESSION['admin_id'])) {
            $_SESSION['csrf_token'] ??= bin2hex(random_bytes(32));
        }
        respond(200, [
            'needsSetup' => $needsSetup,
            'authenticated' => !empty($_SESSION['admin_id']),
            'username' => $_SESSION['username'] ?? null,
            'csrfToken' => $_SESSION['csrf_token'] ?? null,
        ]);
    }

    if ($method === 'POST' && $action === 'setup') {
        if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
            respond(403, ['error' => 'La configuración inicial solo se permite desde esta computadora.']);
        }
        $data = requestData();
        $username = trim((string)($data['username'] ?? ''));
        $password = (string)($data['password'] ?? '');
        if (!preg_match('/^[\pL\pN_.-]{3,32}$/u', $username) || strlen($password) < 12 || strlen($password) > 72) {
            respond(422, ['error' => 'Usa un usuario de 3 a 32 caracteres y una contraseña de 12 a 72 caracteres.']);
        }

        $pdo->beginTransaction();
        if ((int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn() !== 0) {
            $pdo->rollBack();
            respond(403, ['error' => 'La configuración inicial ya se completó. Inicia sesión.']);
        }
        $statement = $pdo->prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)');
        $statement->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
        $adminId = (int)$pdo->lastInsertId();
        $pdo->commit();
        session_regenerate_id(true);
        $_SESSION['admin_id'] = $adminId;
        $_SESSION['username'] = $username;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        respond(201, ['authenticated' => true, 'username' => $username, 'csrfToken' => $_SESSION['csrf_token']]);
    }

    if ($method === 'POST' && $action === 'login') {
        $data = requestData();
        $statement = $pdo->prepare('SELECT id, username, password_hash FROM admin_users WHERE username = ?');
        $statement->execute([trim((string)($data['username'] ?? ''))]);
        $admin = $statement->fetch();
        if (!$admin || !password_verify((string)($data['password'] ?? ''), $admin['password_hash'])) {
            respond(401, ['error' => 'Usuario o contraseña incorrectos.']);
        }
        session_regenerate_id(true);
        $_SESSION['admin_id'] = (int)$admin['id'];
        $_SESSION['username'] = $admin['username'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        respond(200, ['authenticated' => true, 'username' => $admin['username'], 'csrfToken' => $_SESSION['csrf_token']]);
    }

    if ($method === 'POST' && $action === 'logout') {
        requireAdmin();
        $_SESSION = [];
        session_destroy();
        respond(200, ['authenticated' => false]);
    }

    if ($method === 'GET' && $action === 'admin-products') {
        requireAdmin();
        $rows = $pdo->query('SELECT * FROM products ORDER BY created_at DESC, id DESC')->fetchAll();
        respond(200, array_map('productRow', $rows));
    }

    if ($method === 'POST' && $action === 'save-product') {
        requireAdmin();
        $data = $_POST;
        [$name, $category, $shape, $material, $color, $swatch, $tag] = validateProduct($data);
        $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
        $existing = null;
        if ($id !== false && $id !== null) {
            $statement = $pdo->prepare('SELECT * FROM products WHERE id = ?');
            $statement->execute([$id]);
            $existing = $statement->fetch();
            if (!$existing) {
                respond(404, ['error' => 'No se encontró ese modelo.']);
            }
        }
        $image = saveImage('image', $existing['image_path'] ?? null);
        $overlay = saveImage('overlay', $existing['overlay_path'] ?? null);
        if (!$image || !$overlay) {
            respond(422, ['error' => 'Agrega la foto del modelo y la imagen frontal transparente para la prueba virtual.']);
        }

        if ($existing) {
            $statement = $pdo->prepare(
                'UPDATE products SET name=?, category=?, shape=?, material=?, color=?, swatch=?, image_path=?, overlay_path=?, tag=? WHERE id=?'
            );
            $statement->execute([$name, $category, $shape, $material, $color, $swatch, $image, $overlay, $tag, $id]);
            if ($existing['image_path'] !== $image) {
                cleanupImage($existing['image_path'], $pdo);
            }
            if ($existing['overlay_path'] !== $overlay) {
                cleanupImage($existing['overlay_path'], $pdo);
            }
            respond(200, ['product' => productRow(array_merge($existing, [
                'name' => $name, 'category' => $category, 'shape' => $shape, 'material' => $material,
                'color' => $color, 'swatch' => $swatch, 'image_path' => $image, 'overlay_path' => $overlay, 'tag' => $tag,
            ]))]);
        }

        $statement = $pdo->prepare(
            'INSERT INTO products (name, category, shape, material, color, swatch, image_path, overlay_path, tag) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([$name, $category, $shape, $material, $color, $swatch, $image, $overlay, $tag]);
        $id = (int)$pdo->lastInsertId();
        respond(201, ['product' => productRow([
            'id' => $id, 'name' => $name, 'category' => $category, 'shape' => $shape, 'material' => $material,
            'color' => $color, 'swatch' => $swatch, 'image_path' => $image, 'overlay_path' => $overlay, 'tag' => $tag,
        ])]);
    }

    if ($method === 'POST' && $action === 'delete-product') {
        requireAdmin();
        $data = requestData();
        $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id) {
            respond(422, ['error' => 'El modelo indicado no es válido.']);
        }
        $statement = $pdo->prepare('SELECT image_path, overlay_path FROM products WHERE id = ?');
        $statement->execute([$id]);
        $existing = $statement->fetch();
        if (!$existing) {
            respond(404, ['error' => 'No se encontró ese modelo.']);
        }
        $statement = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $statement->execute([$id]);
        cleanupImage($existing['image_path'], $pdo);
        cleanupImage($existing['overlay_path'], $pdo);
        respond(200, ['deleted' => true]);
    }

    respond(404, ['error' => 'La acción solicitada no existe.']);
} catch (PDOException $error) {
    error_log('LUMVEO database error: ' . $error->getMessage());
    respond(500, ['error' => 'No se pudo acceder a la base de datos. Revisa la configuración local de XAMPP.']);
} catch (Throwable $error) {
    error_log('LUMVEO API error: ' . $error->getMessage());
    respond(500, ['error' => 'Ocurrió un error interno al procesar la solicitud.']);
}
