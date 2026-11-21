"""Hash de contraseñas de clientes.

Se usa SHA-256 en hexadecimal para que coincida exactamente con los hashes
generados en MySQL con SHA2('contraseña', 256) (script de población).
"""
import hashlib
import hmac


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    # compare_digest: comparación en tiempo constante (evita timing attacks).
    # lower(): MySQL devuelve SHA2 en minúsculas, pero por las dudas.
    return hmac.compare_digest(hash_password(password), (password_hash or "").lower())
