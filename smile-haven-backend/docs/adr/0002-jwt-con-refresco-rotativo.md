# 0002. JWT de acceso con refresco rotativo

Estado: aceptada (JWT es un requisito del proyecto).

## Decisión

- **Access token:** JWT firmado, vida de 15 minutos. Claims: `sub`, `rol`, `iss`, `aud`, `iat`, `exp`, `jti`.
  Se valida siempre el algoritmo permitido, `iss`, `aud` y `exp`. El frontend (React) lo guarda solo en memoria, nunca en localStorage ni en la URL.
- **Refresh token:** valor aleatorio opaco de 256 bits, guardado en la base de datos solo como hash. Viaja en una cookie `httpOnly`, `Secure`, `SameSite=Strict`, con `Path=/auth`.
- **Rotación:** cada refresco invalida el anterior y crea uno nuevo en la misma familia. Si se presenta un refresco ya usado, se revoca toda la familia (posible robo).
- **Cierre de sesión:** se revoca la familia en la base de datos. Hay un límite absoluto de vida de la sesión.
- **Refresco y CSRF:** `POST /auth/refresco` exige la cabecera `X-Requested-With` además de la cookie.
- **Login:** mensaje de error genérico, límite de intentos por correo e IP, contraseñas con argon2id.

## Consecuencias

- Un access token robado funciona hasta 15 minutos. Es el costo de usar JWT; por eso la vida es corta.
- Revocar de inmediato un access token requiere una lista de `jti` revocados, que se evalúa solo si se necesita.
- La clave de firma se rota con un identificador `kid`.
