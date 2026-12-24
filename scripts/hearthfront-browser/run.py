"""Serve the production build and real Django APIs for an isolated browser smoke test."""

import argparse
import functools
import json
import os
import subprocess
import sys
import threading
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
from contextlib import closing
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import uuid4

REPOSITORY = Path(__file__).resolve().parents[2]
USERNAME = 'HearthfrontTester'
PASSWORD = 'Browser-Game-Test-Only-42'
HOP_HEADERS = {
    'connection',
    'content-length',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
}


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--backend-dir', type=Path, default=REPOSITORY / '.hearthfront-backend')
    parser.add_argument('--frontend-build', type=Path, default=REPOSITORY / 'build')
    parser.add_argument('--artifacts', type=Path, default=REPOSITORY / 'test-results/hearthfront')
    parser.add_argument('--api-port', type=int, default=18766)
    parser.add_argument('--frontend-port', type=int, default=18765)
    parser.add_argument('--postgres-port', type=int, default=int(os.getenv('HEARTHFRONT_POSTGRES_PORT', '5432')))
    parser.add_argument('--redis-port', type=int, default=int(os.getenv('HEARTHFRONT_REDIS_PORT', '6379')))
    return parser.parse_args()


def database_command(port, command, database_name):
    import psycopg2
    from psycopg2 import sql

    with closing(
        psycopg2.connect(
            host='127.0.0.1',
            port=port,
            user='thenewboston',
            password='thenewboston',
            dbname='thenewboston',
            connect_timeout=10,
        )
    ) as connection:
        connection.autocommit = True
        with connection.cursor() as cursor:
            cursor.execute(sql.SQL(command).format(sql.Identifier(database_name)))


def configure_backend(args, database_name):
    # The fixture must never inherit a developer's deployed storage or analytics settings.
    for key in list(os.environ):
        if key.startswith('THENEWBOSTON_SETTING_'):
            del os.environ[key]
    settings_file = args.artifacts / 'settings.py'
    settings_file.write_text('# Intentionally isolated browser-test settings; overrides are explicit below.\n')
    os.environ.update(
        {
            'DJANGO_SETTINGS_MODULE': 'thenewboston.project.settings',
            'THENEWBOSTON_SETTING_LOCAL_SETTINGS_PATH': str(settings_file),
            'THENEWBOSTON_SETTING_SECRET_KEY': 'hearthfront-isolated-browser-test-key',
            'THENEWBOSTON_SETTING_DATABASES': json.dumps(
                {
                    'default': {
                        'HOST': '127.0.0.1',
                        'PORT': str(args.postgres_port),
                        'NAME': database_name,
                        'USER': 'thenewboston',
                        'PASSWORD': 'thenewboston',
                    }
                }
            ),
            'THENEWBOSTON_SETTING_CHANNEL_LAYERS': json.dumps(
                {
                    'default': {'CONFIG': {'hosts': [['127.0.0.1', args.redis_port]]}},
                }
            ),
            'THENEWBOSTON_SETTING_CELERY_BROKER_URL': f'redis://127.0.0.1:{args.redis_port}',
            'THENEWBOSTON_SETTING_ORDER_PROCESSING_REDIS_URL': f'redis://127.0.0.1:{args.redis_port}',
            'THENEWBOSTON_SETTING_DEBUG': 'false',
            'THENEWBOSTON_SETTING_IS_DEPLOYED': 'false',
            'THENEWBOSTON_SETTING_POSTHOG_ENABLED': 'false',
            'THENEWBOSTON_SETTING_SENTRY_DSN': 'null',
            'HEARTHFRONT_TEST_ORIGIN': f'http://127.0.0.1:{args.frontend_port}',
            'HEARTHFRONT_TEST_API_ORIGIN': f'http://127.0.0.1:{args.api_port}',
            'HEARTHFRONT_TEST_USERNAME': USERNAME,
            'HEARTHFRONT_TEST_PASSWORD': PASSWORD,
            'HEARTHFRONT_TEST_ARTIFACTS': str(args.artifacts),
            'PYTHONUNBUFFERED': '1',
        }
    )
    sys.path.insert(0, str(args.backend_dir))


def frontend_handler(api_origin, output):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, message, *values):
            print(f'{self.log_date_time_string()} {message % values}', file=output, flush=True)

        def do_GET(self):
            if urllib.parse.urlsplit(self.path).path.startswith('/api/'):
                return self.proxy()
            if not Path(self.translate_path(self.path)).is_file():
                path = urllib.parse.urlsplit(self.path).path
                if path.startswith('/static/') or Path(path).suffix:
                    return self.send_error(404)
                self.path = '/index.html'
            return super().do_GET()

        def do_HEAD(self):
            if urllib.parse.urlsplit(self.path).path.startswith('/api/'):
                return self.proxy()
            return super().do_HEAD()

        def proxy(self):
            if not urllib.parse.urlsplit(self.path).path.startswith('/api/'):
                return self.send_error(405)
            length = int(self.headers.get('Content-Length', 0))
            payload = self.rfile.read(length) if length else None
            headers = {
                key: value
                for key, value in self.headers.items()
                if key.lower() not in HOP_HEADERS | {'host', 'accept-encoding'}
            }
            request = urllib.request.Request(api_origin + self.path, data=payload, headers=headers, method=self.command)
            try:
                response = urllib.request.urlopen(request, timeout=30)
            except urllib.error.HTTPError as error:
                response = error
            except urllib.error.URLError as error:
                self.log_error('Backend connection failed: %s', error.reason)
                return self.send_error(502, 'Backend unavailable')
            with response:
                data = response.read()
                self.send_response(response.status)
                for key, value in response.headers.items():
                    if key.lower() not in HOP_HEADERS:
                        self.send_header(key, value)
                self.send_header('Content-Length', len(data))
                self.end_headers()
                if self.command != 'HEAD':
                    self.wfile.write(data)

        do_POST = proxy
        do_PUT = proxy
        do_PATCH = proxy
        do_DELETE = proxy
        do_OPTIONS = proxy

    return Handler


def wait_for_api(origin, process):
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline and process.poll() is None:
        try:
            with urllib.request.urlopen(origin + '/api/hearthfront/catalog', timeout=1) as response:
                if response.status == 200:
                    return
        except (OSError, urllib.error.URLError):
            time.sleep(0.2)
    raise RuntimeError('Django API did not become ready; see backend.log.')


def main():
    args = arguments()
    args.backend_dir = args.backend_dir.resolve()
    args.frontend_build = args.frontend_build.resolve()
    args.artifacts = args.artifacts.resolve()
    args.artifacts.mkdir(parents=True, exist_ok=True)
    if not (args.backend_dir / 'thenewboston/manage.py').is_file():
        raise RuntimeError(f'Backend checkout not found: {args.backend_dir}')
    if not (args.frontend_build / 'index.html').is_file():
        raise RuntimeError('Build the frontend before running the browser smoke test.')

    database_name = f'hearthfront_browser_{uuid4().hex[:16]}'
    backend = server = connections = None
    database_created = False
    api_origin = f'http://127.0.0.1:{args.api_port}'
    try:
        database_command(args.postgres_port, 'CREATE DATABASE {}', database_name)
        database_created = True
        configure_backend(args, database_name)
        import django

        django.setup()
        from django.contrib.auth import get_user_model
        from django.core.management import call_command
        from django.db import connections

        with (args.artifacts / 'bootstrap.log').open('w') as output:
            revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=args.backend_dir, text=True).strip()
            print(f'Backend revision: {revision}', file=output, flush=True)
            call_command('migrate', interactive=False, verbosity=1, stdout=output, stderr=output)
            call_command('verify_hearthfront', stdout=output, stderr=output)
            get_user_model().objects.create_user(USERNAME, password=PASSWORD)
            print('Created an ordinary site user; browser JWT requests provision Hearthfront.', file=output, flush=True)
        print('Fresh database migrated and Hearthfront verified. Starting the real API.', flush=True)

        with (
            (args.artifacts / 'backend.log').open('w') as backend_output,
            (args.artifacts / 'frontend.log').open('w') as frontend_output,
        ):
            backend = subprocess.Popen(
                [
                    sys.executable,
                    '-m',
                    'daphne',
                    '-b',
                    '127.0.0.1',
                    '-p',
                    str(args.api_port),
                    'thenewboston.project.asgi:application',
                ],
                cwd=args.backend_dir,
                stdout=backend_output,
                stderr=subprocess.STDOUT,
                env=os.environ,
            )
            wait_for_api(api_origin, backend)
            handler = functools.partial(
                frontend_handler(api_origin, frontend_output), directory=str(args.frontend_build)
            )
            server = ThreadingHTTPServer(('127.0.0.1', args.frontend_port), handler)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            browser_log = args.artifacts / 'browser.log'
            print(f'Browser checking {os.environ["HEARTHFRONT_TEST_ORIGIN"]}; artifacts: {args.artifacts}', flush=True)
            try:
                with browser_log.open('w') as output:
                    result = subprocess.run(
                        ['node', str(Path(__file__).with_name('smoke.mjs'))],
                        stdout=output,
                        stderr=subprocess.STDOUT,
                        env=os.environ,
                        timeout=360,
                    )
            finally:
                if browser_log.exists():
                    print(browser_log.read_text(), flush=True)
            return result.returncode
    except Exception:
        with (args.artifacts / 'harness-error.log').open('w') as output:
            traceback.print_exc(file=output)
        raise
    finally:
        if server:
            server.shutdown()
            server.server_close()
        if backend and backend.poll() is None:
            backend.terminate()
            try:
                backend.wait(timeout=10)
            except subprocess.TimeoutExpired:
                backend.kill()
                backend.wait()
        if connections:
            connections.close_all()
        if database_created:
            database_command(args.postgres_port, 'DROP DATABASE {} WITH (FORCE)', database_name)


if __name__ == '__main__':
    sys.exit(main())
