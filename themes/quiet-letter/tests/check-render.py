"""Verify the engine's generated synthetic pages; run against three fixture directories."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
from lxml import html

root = Path(sys.argv[1]).resolve()
total = 0
for site, expected, index_count in [('mock-site',38,12),('mock-empty',11,0),('mock-alt',38,12)]:
    output = root / site / 'output'
    pages = list(output.rglob('*.html'))
    assert len(pages) == expected, (site,len(pages))
    entries = json.loads((output/'api/search.json').read_text()) or []
    assert len(entries) == index_count
    assert all('hidden-sentinel' not in row['link'] and 'draft-sentinel' not in row['link'] for row in entries)
    for page in pages:
        source = page.read_text()
        tree = html.fromstring(source)
        assert len(tree.xpath('//h1')) == 1, page
        assert len(tree.xpath('//link[@rel="canonical"]')) == 1, page
        assert len(tree.xpath('//meta[@name="description"]')) <= 1, page
        assert '{%' not in source, page
        for ref in tree.xpath('//@href|//img/@src|//script/@src'):
            u = urlsplit(ref)
            if ref.startswith('/') and not ref.startswith('//'):
                assert (output/u.path.lstrip('/')).exists(), (page,ref)
        total += 1
    assert not any('draft-sentinel' in str(p) for p in pages)
    if site == 'mock-empty':
        assert not (output/'feed.xml').exists()
    else:
        assert (output/'feed.xml').exists()
    print(f'{site}: {len(pages)} pages, {len(entries)} visible search entries, valid local targets')
print(f'{total} real HTML pages passed')
