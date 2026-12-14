<?php
declare(strict_types=1);

/* =========================================================
   CONFIGURACIÓN — revisa estos valores antes de subir
   ========================================================= */
const DESTINATARIOS   = ['gouffraygit remote -v@gmail.com'];            // quién recibe los mensajes
const REMITENTE       = 'no-responder@emfadmin.com.co';    // debe ser un correo de TU dominio/hosting
const ASUNTO_PREFIJO  = 'Contacto web';
const ESPERA_SEGUNDOS = 30;                                // mínimo entre envíos de una misma sesión

date_default_timezone_set('America/Bogota');

/* ---------- Utilidades ---------- */
function responder(int $codigo, array $datos): void
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function limpiar(string $v, bool $multilinea = false): string
{
    $v = trim(str_replace(["\r\n", "\r"], "\n", $v));
    // Elimina caracteres de control (conserva saltos de línea en el mensaje)
    $v = $multilinea
        ? preg_replace('/[^\P{C}\n]+/u', '', $v)
        : preg_replace('/\p{C}+/u', '', $v);
    return $v ?? '';
}

function largo(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

function cabecera_mime(string $s): string
{
    return function_exists('mb_encode_mimeheader')
        ? mb_encode_mimeheader($s, 'UTF-8', 'B', "\r\n")
        : '=?UTF-8?B?' . base64_encode($s) . '?=';
}

/* ---------- Solo POST ---------- */
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    responder(405, ['ok' => false, 'mensaje' => 'Método no permitido.']);
}

/* ---------- Anti-spam: honeypot (responde "ok" para no dar pistas al bot) ---------- */
if (trim((string)($_POST['sitio_web'] ?? '')) !== '') {
    responder(200, ['ok' => true]);
}

/* ---------- Límite por sesión ---------- */
@session_start();
$ahora = time();
if (isset($_SESSION['ultimo_envio']) && ($ahora - (int)$_SESSION['ultimo_envio']) < ESPERA_SEGUNDOS) {
    responder(429, ['ok' => false, 'mensaje' => 'Espera unos segundos antes de enviar otro mensaje.']);
}

/* ---------- Datos ---------- */
$nombre   = limpiar((string)($_POST['nombre']   ?? ''));
$correo   = limpiar((string)($_POST['correo']   ?? ''));
$telefono = limpiar((string)($_POST['telefono'] ?? ''));
$mensaje  = limpiar((string)($_POST['mensaje']  ?? ''), true);
$acepto   = ($_POST['acepto'] ?? '') === '1';

/* ---------- Validación (misma lógica que el JS; el JS nunca es suficiente) ---------- */
$errores = [];

if (largo($nombre) < 3 || largo($nombre) > 120) {
    $errores['nombre'] = 'Escribe tu nombre o el de la copropiedad (3 a 120 caracteres).';
}
if (strlen($correo) > 254 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    $errores['correo'] = 'Revisa el correo: debe tener la forma nombre@dominio.com.';
}
$digitos = preg_replace('/\D/', '', $telefono) ?? '';
if (strlen($digitos) === 12 && strpos($digitos, '57') === 0) {
    $digitos = substr($digitos, 2);
}
if (!preg_match('/^[\d\s+()\-]+$/', $telefono) || strlen($digitos) !== 10) {
    $errores['telefono'] = 'El número debe tener 10 dígitos, por ejemplo 310 000 0000.';
}
if (largo($mensaje) < 10 || largo($mensaje) > 2000) {
    $errores['mensaje'] = 'El mensaje debe tener entre 10 y 2000 caracteres.';
}
if (!$acepto) {
    $errores['acepto'] = 'Debes autorizar el tratamiento de tus datos para poder enviar el mensaje.';
}

if ($errores) {
    responder(422, ['ok' => false, 'errores' => $errores]);
}

/* ---------- Armado del correo ---------- */
$asunto = cabecera_mime(ASUNTO_PREFIJO . ' - ' . (function_exists('mb_substr') ? mb_substr($nombre, 0, 60, 'UTF-8') : substr($nombre, 0, 60)));

$cuerpo = implode("\r\n", [
    'Nuevo mensaje desde el formulario del sitio web',
    str_repeat('-', 48),
    'Nombre:   ' . $nombre,
    'Correo:   ' . $correo,
    'Teléfono: ' . $telefono,
    '',
    'Mensaje:',
    str_replace("\n", "\r\n", $mensaje),
    '',
    str_repeat('-', 48),
    'Autorización de datos: aceptada',
    'Fecha: ' . date('Y-m-d H:i:s') . ' (hora Bogotá)',
    'IP: ' . ($_SERVER['REMOTE_ADDR'] ?? 'desconocida'),
]);

$cabeceras = [
    'From'         => '"Sitio web EMF" <' . REMITENTE . '>',
    'Reply-To'     => $correo,   // ya validado con FILTER_VALIDATE_EMAIL: no admite saltos de línea
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => '8bit',
    'X-Mailer'     => 'PHP/' . PHP_VERSION,
];

/* ---------- Envío ---------- */
// El 5.º parámetro (-f) fija el remitente del sobre; mejora la entrega en muchos hostings.
// Si tu hosting lo rechaza, quítalo.
$enviado = mail(implode(',', DESTINATARIOS), $asunto, $cuerpo, $cabeceras, '-f' . REMITENTE);

if (!$enviado) {
    error_log('enviar.php: mail() devolvió false (destino: ' . implode(',', DESTINATARIOS) . ')');
    responder(500, ['ok' => false, 'mensaje' => 'No pudimos enviar tu mensaje en este momento. Inténtalo de nuevo o contáctanos por teléfono o WhatsApp.']);
}

$_SESSION['ultimo_envio'] = $ahora;
responder(200, ['ok' => true]);
