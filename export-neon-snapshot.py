"""Read-only Neon export for the existing private logical backup format.

Offline migration helper only; the new application runtime is C#/.NET.
References: https://www.psycopg.org/psycopg3/docs/basic/transactions.html
No provider credentials or private rows are printed.
"""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit, parse_qs
import zipfile

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools-local' / 'python-neon'))


def encode(value):
    if isinstance(value, datetime.datetime):
        return {'$datetime': value.isoformat()}
    raise TypeError('Unsupported snapshot value type')


def export(env_file, schema_backup, output):
    import psycopg
    from psycopg import sql
    from dotenv import dotenv_values

    url = dotenv_values(env_file).get('DATABASE_URL', '')
    parsed = urlsplit(url)
    if not (parsed.hostname or '').endswith('.neon.tech'):
        raise ValueError('Cần URL Neon hợp lệ trong tệp cấu hình riêng.')
    if parse_qs(parsed.query).get('sslmode', [''])[0] not in ('require', 'verify-full', 'verify-ca'):
        raise ValueError('Kết nối nguồn phải bật TLS.')
    # The existing SQL Server snapshot supplies canonical table/column casing.
    # It is never used as the source of current rows.
    with zipfile.ZipFile(schema_backup) as archive:
        info = archive.getinfo('database-private.json')
        if info.file_size > 256 * 1024 * 1024:
            raise ValueError('Bản sao schema quá lớn.')
        baseline = json.loads(archive.read(info))
    if baseline.get('format') != 'sqlserver-logical-private-v1':
        raise ValueError('Sai định dạng bản sao schema.')
    snapshot = {'format': baseline['format'], 'created': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'source': 'neon-readonly', 'tables': {}}
    with psycopg.connect(url, connect_timeout=15) as conn:
        conn.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
        actual = {r[0] for r in conn.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='dbo' AND table_type='BASE TABLE'")}
        if actual != {name.lower() for name in baseline['tables']}:
            raise ValueError('Schema nguồn thay đổi; cần đối chiếu trước khi chuyển.')
        for name, metadata in baseline['tables'].items():
            columns = metadata['columns']
            observed = {r[0] for r in conn.execute('SELECT column_name FROM information_schema.columns WHERE table_schema=%s AND table_name=%s', ('dbo', name.lower()))}
            if observed != {c.lower() for c in columns}:
                raise ValueError('Cột nguồn thay đổi: ' + name)
            query = sql.SQL('SELECT {} FROM {}.{}').format(sql.SQL(',').join(sql.Identifier(c.lower()) for c in columns), sql.Identifier('dbo'), sql.Identifier(name.lower()))
            rows = [list(row) for row in conn.execute(query)]
            if name == 'PhienDangNhap':
                for row in rows:
                    row[columns.index('DaThuHoi')] = 1
            snapshot['tables'][name] = {'columns': columns, 'rows': rows}
    output = Path(output).resolve()
    private_root = (Path(__file__).resolve().parent / 'private').resolve()
    if not output.is_relative_to(private_root) or output.suffix.lower() != '.zip':
        raise ValueError('Chỉ cho phép lưu ZIP trong migration-dotnet/private/.')
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, 'x', zipfile.ZIP_DEFLATED) as archive:
        archive.writestr('database-private.json', json.dumps(snapshot, ensure_ascii=False, default=encode).encode('utf-8'))
        archive.writestr('LUU-Y-RIENG-TU.txt', 'Du lieu rieng tu. Khong publish. Phien dang nhap da thu hoi tai dich; nguon khong thay doi.')
    print(json.dumps({'file': output.name, 'sha256': hashlib.sha256(output.read_bytes()).hexdigest(), 'counts': {k: len(v['rows']) for k, v in snapshot['tables'].items()}}, ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Sao lưu Neon chỉ đọc, không thay đổi nguồn.')
    parser.add_argument('--env-file', required=True)
    parser.add_argument('--schema-backup', required=True)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    try:
        export(args.env_file, args.schema_backup, args.output)
    except Exception as exc:
        # Connection exception strings may include credentials: show only type.
        print('Không xuất được snapshot: ' + type(exc).__name__, file=sys.stderr)
        sys.exit(1)
