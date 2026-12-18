<?php
declare(strict_types=1);

/* Devuelve la hora actual del SERVIDOR (en milisegundos, formato UNIX).
   js/whatsapp.js la usa para no depender del reloj del dispositivo del visitante. */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

echo json_encode(['ts' => (int) round(microtime(true) * 1000)]);
