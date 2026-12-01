#!/usr/bin/env python3
"""
Felek Mangalbasi -- Supabase Storage -> FTP Gorsel Senkronizasyonu
===============================================================================
Admin panelinden Supabase Storage'a yuklenen yeni gorselleri otomatik olarak
indirip IIS/FTP sunucusundaki /images/<klasor>/<dosya> yoluna yukler.

Kullanilan degiskenler (ortam degiskeni > .env):
  FTP_HOST, FTP_USER, FTP_PASS
  SUPABASE_URL, SUPABASE_ANON_KEY (veya js/config.js varsayilanlari)

Kullanim:
  python sync_supabase_images.py --dry-run   # FTP'ye yazmadan kontrol eder
  python sync_supabase_images.py             # eksik/yeni gorselleri yukler
===============================================================================
"""

import ftplib
import io
import json
import os
import re
import sys
import urllib.request
from urllib.parse import urlparse

from tools_config import get

DEFAULT_SUPABASE_URL = 'https://efltjgimkjjtagfebmha.supabase.co'
DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_qbZn4_rrYtoyhXEyJdIb3Q_ctEOMAgE'
STORAGE_PREFIX = '/storage/v1/object/public/images/'


def fetch_supabase_rows(supa_url, anon_key, table):
    req = urllib.request.Request(
        f'{supa_url.rstrip("/")}/rest/v1/{table}?select=image',
        headers={
            'apikey': anon_key,
            'Authorization': f'Bearer {anon_key}',
        },
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.loads(res.read().decode('utf-8'))


def collect_storage_urls(supa_url, anon_key):
    urls = []
    seen = set()
    for table in ('categories', 'menu_items'):
        for row in fetch_supabase_rows(supa_url, anon_key, table):
            img = (row.get('image') or '').strip()
            if not img or STORAGE_PREFIX not in img:
                continue
            parsed = urlparse(img)
            idx = parsed.path.find(STORAGE_PREFIX)
            if idx < 0:
                continue
            rel = parsed.path[idx + len(STORAGE_PREFIX):].lstrip('/')
            if not rel or '..' in rel or not re.match(r'^[a-zA-Z0-9_./-]+$', rel):
                continue
            if rel not in seen:
                seen.add(rel)
                urls.append((img, f'images/{rel}'))
    return urls


def ensure_ftp_dir(ftp, remote_dir, checked):
    norm = remote_dir.replace('\\', '/').strip('/')
    if not norm or norm in checked:
        return
    cur = ''
    for part in norm.split('/'):
        if not part:
            continue
        cur += '/' + part
        if cur not in checked:
            try:
                ftp.cwd(cur)
            except Exception:
                try:
                    ftp.mkd(cur)
                except Exception:
                    pass
            checked.add(cur)
    ftp.cwd('/')
    checked.add(norm)


def main():
    dry_run = '--dry-run' in sys.argv
    supa_url = get('SUPABASE_URL', DEFAULT_SUPABASE_URL)
    anon_key = get('SUPABASE_ANON_KEY', DEFAULT_SUPABASE_ANON_KEY)

    try:
        pairs = collect_storage_urls(supa_url, anon_key)
    except Exception as e:
        print(f'[HATA] Supabase gorselleri okunamadi: {e}', file=sys.stderr)
        return 1

    print(f'[BILGI] Supabase Storage uzerinde {len(pairs)} adet gorsel bulundu.')
    if not pairs:
        print('[TAMAM] Senkronize edilecek yeni Supabase Storage gorseli yok.')
        return 0

    if dry_run:
        for src_url, remote_path in pairs:
            print(f'  [DRY-RUN] {src_url} -> {remote_path}')
        return 0

    ftp_host = get('FTP_HOST')
    ftp_user = get('FTP_USER')
    ftp_pass = get('FTP_PASS')
    if not (ftp_host and ftp_user and ftp_pass):
        print('[HATA] Eksik FTP kimlik bilgisi (FTP_HOST / FTP_USER / FTP_PASS).', file=sys.stderr)
        return 1

    ftp = ftplib.FTP(ftp_host, timeout=30)
    ftp.login(ftp_user, ftp_pass)
    checked_dirs = set()
    uploaded = 0
    skipped = 0

    for src_url, remote_path in pairs:
        with urllib.request.urlopen(src_url, timeout=30) as resp:
            data = resp.read()
        remote_dir = os.path.dirname(remote_path)
        if remote_dir:
            ensure_ftp_dir(ftp, remote_dir, checked_dirs)

        try:
            if ftp.size(remote_path) == len(data):
                skipped += 1
                continue
        except Exception:
            pass

        ftp.storbinary(f'STOR {remote_path}', io.BytesIO(data))
        uploaded += 1
        print(f'  [YUKLENDI] {remote_path} ({len(data)} bayt)')

    try:
        ftp.quit()
    except Exception:
        pass

    print(f'[TAMAM] Yuklenen: {uploaded} | Zaten guncel: {skipped}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
