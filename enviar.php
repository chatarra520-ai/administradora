<?php
if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $nombre   = trim($_POST["nombre"] ?? "");
    $correo   = trim($_POST["correo"] ?? "");
    $telefono = trim($_POST["telefono"] ?? "");
    $mensaje  = trim($_POST["mensaje"] ?? "");

    // Validación mínima
    if (!$nombre || !filter_var($correo, FILTER_VALIDATE_EMAIL) || !$mensaje) {
        echo "Datos inválidos";
        exit;
    }

    $destinatario = "admin@emfadmin.com.co";
    $asunto = "Nuevo mensaje de contacto";

    $contenido = "Nombre: $nombre\n";
    $contenido .= "Correo: $correo\n";
    $contenido .= "Teléfono: $telefono\n\n";
    $contenido .= "Mensaje:\n$mensaje";

    $headers = "From: $nombre <$correo>\r\n";
    $headers .= "Reply-To: $correo\r\n";
    $headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

    if (mail($destinatario, $asunto, $contenido, $headers)) {

        echo '
        <!DOCTYPE html>
        <html>
        <head>
        <meta charset="UTF-8">
        <style>
        body { margin:0; font-family: Arial; }

        .modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.6);
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .modal-box {
          background: #fff;
          padding: 25px;
          border-radius: 8px;
          text-align: center;
        }
        </style>
        </head>

        <body>

        <div class="modal">
          <div class="modal-box">
            <h3>Mensaje enviado</h3>
            <p>Redirigiendo...</p>
          </div>
        </div>

        <script>
        setTimeout(function() {
          window.location.href = "https://emfadmin.com.co/#contacto";
        }, 2000);
        </script>

        </body>
        </html>
        ';

    } else {

        echo '
        <!DOCTYPE html>
        <html>
        <head>
        <meta charset="UTF-8">
        <style>
        body { margin:0; font-family: Arial; }

        .modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.6);
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .modal-box {
          background: #fff;
          padding: 25px;
          border-radius: 8px;
          text-align: center;
        }
        </style>
        </head>

        <body>

        <div class="modal">
          <div class="modal-box">
            <h3>Error al enviar</h3>
            <p>Volviendo...</p>
          </div>
        </div>

        <script>
        setTimeout(function() {
          window.location.href = "https://emfadmin.com.co/#contacto";
        }, 3000);
        </script>

        </body>
        </html>
        ';
    }
}
?>