from contextlib import contextmanager
from queue import Empty, LifoQueue
import threading
import psycopg
from psycopg.rows import dict_row
from backend.config import Config

_POOL_MAX_SIZE = 8
_pool = LifoQueue(maxsize=_POOL_MAX_SIZE)
_pool_lock = threading.Lock()


def _conninfo() -> str:
    url = Config.DATABASE_URL
    if not url:
        raise RuntimeError("DATABASE_URL is not configured in environment.")
    if "sslmode=" not in url:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}sslmode=require"
    return url


def _open_new_conn():
    return psycopg.connect(
        _conninfo(),
        row_factory=dict_row,
        prepare_threshold=None,
        connect_timeout=8,
        keepalives=1,
        keepalives_idle=30,
        keepalives_interval=10,
        keepalives_count=3,
    )


def _acquire_conn():
    while True:
        try:
            conn = _pool.get_nowait()
        except Empty:
            return _open_new_conn()

        if conn.closed or conn.broken:
            try:
                conn.close()
            except Exception:
                pass
            continue
        return conn


def _release_conn(conn, broken: bool = False):
    if broken or conn.closed or conn.broken:
        try:
            conn.close()
        except Exception:
            pass
        return

    try:
        _pool.put_nowait(conn)
    except Exception:
        try:
            conn.close()
        except Exception:
            pass


def close_pool():
    """Close all idle pooled database connections."""
    with _pool_lock:
        while True:
            try:
                conn = _pool.get_nowait()
                conn.close()
            except Empty:
                break
            except Exception:
                pass


@contextmanager
def get_conn(readonly: bool = False):
    conn = _acquire_conn()
    broken = False
    try:
        if readonly:
            conn.autocommit = True
        yield conn
        if not readonly:
            conn.commit()
    except (psycopg.OperationalError, psycopg.InterfaceError):
        broken = True
        if not conn.autocommit:
            try:
                conn.rollback()
            except Exception:
                pass
        raise
    except Exception:
        if not conn.autocommit:
            try:
                conn.rollback()
            except Exception:
                broken = True
        raise
    finally:
        if readonly and not broken and not conn.closed:
            try:
                conn.autocommit = False
            except Exception:
                broken = True
        _release_conn(conn, broken=broken)


def _run_with_retry(fn, readonly: bool = False):
    try:
        with get_conn(readonly=readonly) as conn:
            return fn(conn)
    except (psycopg.OperationalError, psycopg.InterfaceError):
        # Retry once with a fresh connection if a pooled socket timed out remotely
        with get_conn(readonly=readonly) as conn:
            return fn(conn)


def fetch_one(query: str, params=None):
    def _op(conn):
        with conn.cursor() as cur:
            cur.execute(query, params or ())
            return cur.fetchone()

    return _run_with_retry(_op, readonly=True)


def fetch_all(query: str, params=None):
    def _op(conn):
        with conn.cursor() as cur:
            cur.execute(query, params or ())
            return cur.fetchall()

    return _run_with_retry(_op, readonly=True)


def execute(query: str, params=None):
    def _op(conn):
        with conn.cursor() as cur:
            cur.execute(query, params or ())
            return cur.rowcount

    return _run_with_retry(_op)
