#!/usr/bin/env python3
"""Copy lesson files into the site and write site/data/lessons.json.
Usage: build.py LESSONS_DIR SITE_DIR
LESSONS_DIR holds chapter-N folders with files named
'N.M Title - Slides.pptx', '... - Worksheet.pdf', '... - Worksheet.docx'."""
import json, re, shutil, sys
from pathlib import Path

src, site = Path(sys.argv[1]), Path(sys.argv[2])
pat = re.compile(r'^(\d+)\.(\d+) (.+) - (Slides|Worksheet)\.(pptx|pdf|docx)$')
kinds = {('Slides', 'pptx'): 'slides', ('Worksheet', 'pdf'): 'pdf', ('Worksheet', 'docx'): 'word'}
lessons = {}
_old = site / 'data' / 'lessons.json'
custom_codes = {l['code'] for l in json.loads(_old.read_text()) if l.get('custom')} if _old.exists() else set()
out_root = site / 'files'
for f in sorted(src.glob('chapter-*/*')):
    m = pat.match(f.name)
    if not m:
        continue
    ch, sec, title, part, ext = m.groups()
    code = f'{ch}.{sec}'
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
    name = f'{code}-{slug}-{part.lower()}.{ext}'
    dest = out_root / f'chapter-{ch}' / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    if code in custom_codes:
        continue
    if not dest.exists() or dest.stat().st_size != f.stat().st_size:
        shutil.copyfile(f, dest)
    l = lessons.setdefault(code, {'code': code, 'chapter': int(ch), 'section': int(sec), 'title': title, 'files': {}})
    l['files'][kinds[(part, ext)]] = f'files/chapter-{ch}/{name}'
# Lessons marked "custom" in the existing lessons.json keep their hand-supplied files.
old = site / 'data' / 'lessons.json'
custom = {l['code']: l for l in json.loads(old.read_text())} if old.exists() else {}
for code, l in custom.items():
    if l.get('custom'):
        lessons[code] = l
links_file = site / 'data' / 'google-slides.json'
links = json.loads(links_file.read_text()) if links_file.exists() else {}
for code, url in links.items():
    if code in lessons and url.startswith('https://docs.google.com/presentation/'):
        lessons[code]['files']['googleSlides'] = url
data = sorted(lessons.values(), key=lambda l: (l['chapter'], l['section']))
(site / 'data').mkdir(parents=True, exist_ok=True)
(site / 'data' / 'lessons.json').write_text(json.dumps(data, indent=1))
print(f'{len(data)} lessons written')
