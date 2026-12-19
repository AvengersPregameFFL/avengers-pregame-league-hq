"""Decorate copies in the Pages build. Never rewrite article prose or interviews in source."""
from html import escape, unescape
import re
from pathlib import Path
from urllib.parse import quote, unquote
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://avengerspregameffl.github.io/avengers-pregame-league-hq/'

def prepare_reader(meta,root=ROOT):
    year=int(meta.get("year",2026))
    archive=sorted(meta.get("archive",[]), key=lambda a:(a["w"],a["n"]))
    if len({a['n'] for a in archive})!=len(archive) or len({a['url'] for a in archive})!=len(archive):
        raise ValueError('Duplicate article')
    for i,s in enumerate(archive):
        if not re.fullmatch(r'stories/[\w./-]+\.html',s['url']) or '..' in s['url']:
            continue
        path=root/s['url']
        if not path.is_file():continue
        src=path.read_text()
        if 'data-ap-reader=' in src:continue
        text=re.sub(r'\s+', ' ',re.sub(r'<[^>]*>',' ',re.sub(r'<(script|style)\b.*?</\1>', '',src,flags=re.S|re.I)))
        when=re.search(r'(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\w*\.? \d{1,2}, '+str(year),text[:500],re.I)
        if when:s['date']=when[0].title()
        elif any(c['n']==s['n'] for c in meta.get('cards',[])):s['date']=meta.get('date','').title()
        img=s.get('image') or meta.get('portraits',{}).get(str(s.get('coach')))
        absolute=ORIGIN+s['url']
        if img and img.startswith('https://'):preview=img
        elif img:preview=ORIGIN+quote(unquote(img.removeprefix('./')),safe='/')
        else:preview=None
        tags={'og:url':absolute,'og:title':s['title'],'og:type':'article','twitter:card':'summary_large_image'}
        if preview:tags.update({'og:image':preview,'twitter:image':preview})
        head=''
        for key,val in tags.items():
            src=re.sub(r"""<meta\b[^>]*?(?:property|name)=["']"""+key+r"""["'][^>]*>""",'',src,flags=re.I)
            head+=f'<meta property="{key}" content="{escape(val,quote=True)}">\n'
        params={'ap-reader':year,'number':s['n'],'week':s['w'],'older':archive[i-1]['url'] if i else '',
                'newer':archive[i+1]['url'] if i+1<len(archive) else ''}
        prefix='../'*(len(Path(s['url']).parts)-1)
        attrs=' '.join(f'data-{k}="{escape(str(v),quote=True)}"' for k,v in params.items())
        head+='<script defer src="'+prefix+'hq/reader.js?v=212" '+attrs+'></script>'
        src=re.sub(r'</head\s*>',lambda m:head+m[0],src,count=1,flags=re.I)
        path.write_text(src)
