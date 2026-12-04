"""Stand-in for the `crypt` module that Python 3.13 removed from the stdlib.

webtiles' userdb.py does `import crypt` / `crypt.crypt(word, salt)`. This file
is copied next to server.py by apply.sh, so it is found before the stdlib and
provides the one function webtiles needs through the system libcrypt (the same
C function the old stdlib module wrapped), on any Python version. Where
there is no libcrypt (macOS), it hashes in Python instead: see _fallback.
"""
import base64
import ctypes
import ctypes.util
import hashlib

_lib = None
for _name in (ctypes.util.find_library("crypt"), "libcrypt.so.1",
              "libcrypt.so.2", "libcrypt.so"):
    if not _name:
        continue
    try:
        _lib = ctypes.CDLL(_name)
        break
    except OSError:
        continue

if _lib is not None:
    _lib.crypt.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
    _lib.crypt.restype = ctypes.c_char_p


def _fallback(word, salt):
    """Without a libcrypt (macOS has none): a salted PBKDF2-SHA256 hash laid
    out like crypt's, so crypt(word, stored_hash) == stored_hash still holds.
    Its hashes are not those of libcrypt: a password database made with one
    does not verify with the other. The local server signs its one user in
    without a password (autologin), so that only matters for a database moved
    between a Mac and Linux."""
    # "$6$salt$..." -> "$6$salt$"; a traditional salt is its first 2 characters
    prefix = salt[:salt.rindex(b"$") + 1] if salt.count(b"$") >= 3 else salt[:2]
    digest = hashlib.pbkdf2_hmac("sha256", word, prefix, 200000)
    return (prefix + base64.b64encode(digest, b"./").rstrip(b"=")).decode("ascii")


def crypt(word, salt):
    """Like the old crypt.crypt(): returns the hash string, or None on error."""
    if isinstance(word, str):
        word = word.encode("utf-8")
    if isinstance(salt, str):
        salt = salt.encode("utf-8")
    if _lib is None:
        return _fallback(word, salt)
    res = _lib.crypt(word, salt)
    return res.decode("ascii") if res else None
