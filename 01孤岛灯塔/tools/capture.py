#!/usr/bin/env python3
"""Playwright 截图与控制台检查。"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'shots' / 'render.png'
    width = int(sys.argv[2]) if len(sys.argv) > 2 else 1600
    height = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
    wait = int(sys.argv[4]) if len(sys.argv) > 4 else 3500
    logs = []
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
            headless=True,
            args=[
                '--use-angle=swiftshader',
                '--enable-unsafe-swiftshader',
                '--disable-gpu-sandbox',
                '--no-sandbox',
            ],
        )
        page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
        page.on('console', lambda m: logs.append({'type': m.type, 'text': m.text}))
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((ROOT / 'index.html').as_uri(), wait_until='load')
        try:
            page.wait_for_function("document.body.dataset.ready === '1'", timeout=30000)
        except Exception as exc:
            errors.append(f'not ready: {exc}')
        page.wait_for_timeout(wait)
        out.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out))
        state = page.evaluate("""() => ({
          ready: document.body.dataset.ready || '',
          error: document.body.dataset.error || '',
          canvas: (() => { const c = document.querySelector('canvas'); return c ? [c.width,c.height,c.clientWidth,c.clientHeight] : null; })(),
          text: document.getElementById('err') ? document.getElementById('err').textContent : ''
        })""")
        browser.close()
    print('SHOT', out)
    print('STATE', json.dumps(state, ensure_ascii=False))
    print('CONSOLE', json.dumps([x for x in logs if x['type'] in ('error', 'warning')], ensure_ascii=False))
    print('PAGEERRORS', json.dumps(errors, ensure_ascii=False))
    if errors or state.get('error'):
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
