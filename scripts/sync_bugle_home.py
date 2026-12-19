#!/usr/bin/env python3
"""Synchronize League HQ headlines and social cover metadata from published Bugle."""
from pathlib import Path
from html import escape, unescape
import re, json
from urllib.parse import unquote, quote, urlsplit
from posixpath import normpath
ROOT = Path(__file__).resolve().parents[1]
def one(pattern, value):
    m = re.search(pattern, value, re.S)
    if not m:
        raise ValueError("Missing required Bugle field: " + pattern)
    return m.group(1)
def issue():
    src = (ROOT / "stories/index.html").read_text()
    grid = one(r'<section class="comic-grid"[^>]*>(.*?)</section>', src)
    cards = []
    for item in re.findall(r'<article\b.*?</article>', grid, re.S):
        card = dict(url=one(r'<a href="\./([^"]+)"', item),
                    image=unescape(one(r'<img\s+src="([^"]+)"', item)),
                    number=one(r'STORY NO\. (\d+)', item),
                    title=unescape(one(r'<strong class="story-title">([^<]+)</strong>', item)),
                    sub=unescape(one(r'<span class="story-sub">([^<]+)</span>', item)))
        for field in ("url", "image"):
            raw = card[field]
            parts = urlsplit(raw)
            if parts.scheme or parts.netloc or parts.path.startswith("/"):
                raise ValueError("Expected local Bugle asset: " + raw)
            resolved = (ROOT / "stories" / unquote(parts.path)).resolve()
            if not resolved.is_relative_to(ROOT) or not resolved.is_file():
                raise FileNotFoundError(raw)
            card[field + "_path"] = resolved
            card[field + "_home"] = "./" + quote(resolved.relative_to(ROOT).as_posix(), safe="/")
        cards.append(card)
    if not cards or len({c["number"] for c in cards}) != len(cards):
        raise ValueError("Expected unique published stories")
    # Editorial pin, not numerical order, controls the headline.
    pin = "036" if any(c["number"] == "036" for c in cards) else "032"
    cards.sort(key=lambda c: c["number"] != pin)
    return dict(cards=cards, label=unescape(one(r'<div class="issue-bar">.*?<strong>(.*?)</strong>', src)), serial=one(r'<div class="mast-top">.*?<span>ISSUE ([^<]+)</span>',src), date=one(r'<div class="issue-bar">.*?<strong>.*?</strong><span>([^<]+)</span>',src))
def sync():
    d=issue()
    cards=d["cards"]
    # The modern index is rendered by hq/app.js; the original editorial markup lives in Classic HQ.
    path=ROOT/"classic.html"
    if not path.exists():
        path=ROOT/"index.html"
    src=path.read_text()
    panel=[]
    rows=[]
    solo_card = ' style="grid-column:1/-1!important;width:100%!important;max-width:none!important"' if len(cards) == 1 else ''
    solo_art = ' style="display:block!important;height:auto!important;min-height:0!important;max-height:none!important;aspect-ratio:auto!important"' if len(cards) == 1 else ''
    solo_image = ' style="position:static!important;display:block!important;width:100%!important;height:auto!important;max-height:none!important;aspect-ratio:auto!important;object-fit:contain!important"' if len(cards) == 1 else ''
    for i,c in enumerate(cards):
        title,sub=escape(c["title"]),escape(c["sub"])
        url,image,number=c["url_home"],c["image_home"],c["number"]
        panel.append(f'<a class="bugle-newstand-card{" bugle-newstand-lead" if i==0 else ""}" href="{url}" aria-label="Read {title}"{solo_card}><div class="bugle-newstand-art"{solo_art}><img src="{image}"{solo_image} alt="{title} comic artwork" loading="{"eager" if i==0 else "lazy"}"><span>{"THE MAIN EVENT · " if i==0 else ""}NO. {number}</span></div><div class="bugle-newstand-caption"><h3>{title}</h3><p>{sub}</p><b>READ STORY →</b></div></a>')
        top_label = '<span class="bugle-top-story-label">TOP STORY</span>' if i==0 else ""
        rows.append(f'<div class="bugle-story-list-entry{" bugle-top-story-entry" if i==0 else ""}" data-story-number="{int(number)}"><a href="{url}"><span class="bugle-serial">NO. {number}</span>{top_label}<strong class="bugle-top-story-title">{title}</strong><img src="{image}" alt="{title} comic artwork" loading="lazy" style="display:block;width:100%;height:auto;max-height:350px;object-fit:contain;margin:8px 0;border:2px solid #171717"><small class="bugle-top-story-score">{sub}</small></a><button class="bugle-share-list-button" type="button" data-bugle-story-url="{url}" data-bugle-story-title="{title}">SHARE STORY ↗</button></div>')
    def replace(pattern, fn):
        nonlocal src
        src,n=re.subn(pattern,fn,src,count=1,flags=re.S)
        if n!=1: raise ValueError("Missing HQ target: "+pattern)
    layout = ' data-story-layout="single"' if len(cards) == 1 else ''
    replace(r'(<div class="bugle-newstand-grid"(?: data-story-layout="single")?>).*?(</div></div><div class="bugle-notify-signup")',lambda m:'<div class="bugle-newstand-grid"'+layout+'>'+"\n"+"\n".join(panel)+"\n"+m[2])
    replace(r'(<nav class="hp-top-stories-list"[^>]*>).*?</nav>',lambda m:m[1]+"".join(rows)+"</nav>")
    replace(r'(<header class="bugle-newstand-head"><div><small>).*?(</small>.*?<p>).*?(</p>)',lambda m:m[1]+"AVENGERS PREGAME FFL · ISSUE "+escape(d["serial"])+m[2]+escape(d["label"])+m[3])
    replace(r'(<div class="hp-story-top"><span>LEAGUE HEADLINES</span><span>).*?(</span>)',lambda m:m[1]+f"{len(cards):02d} {'STORY' if len(cards)==1 else 'STORIES'} · "+escape(d["label"])+m[2])
    replace(r'(<div class="bugle-notify-signup"[^>]*>.*?<p>).*?(</p>)',lambda m:m[1]+f"{len(cards)} featured {'story' if len(cards)==1 else 'stories'}: "+" · ".join(escape(c["title"]) for c in cards)+m[2])
    replace(r'(<div class="bugle-full-issue-action"[^>]*><strong[^>]*>).*?(</strong><p[^>]*>).*?(</p><button[^>]*>).*?(</button>)',lambda m:m[1]+"ISSUE "+escape(d["serial"])+" · "+escape(d["label"])+m[2]+("Read the featured story." if len(cards)==1 else f"Read all {len(cards)} featured stories, with verified results and upcoming matchups.")+m[3]+("SHARE THIS STORY ↗" if len(cards)==1 else "SHARE ALL STORIES ↗")+m[4])
    replace(r'(<div class="bugle-dateline"><span>[^<]*</span><span>).*?(</span>)',lambda m:m[1]+escape(d["label"])+" · ISSUE "+escape(d["serial"])+(" · STORY NO. "+cards[0]["number"] if len(cards)==1 else " · STORIES NO. "+min(c["number"] for c in cards)+"–"+max(c["number"] for c in cards))+" · UPDATED "+escape(d["date"])+m[2])
    replace(r'SHARE THE FULL WEEK \d+ BUGLE',lambda m:"SHARE THE FULL BUGLE") if re.search(r'SHARE THE FULL WEEK \d+ BUGLE',src) else None
    replace(r'const BUGLE_SHARE_TEXT="[^"]*";',lambda m:'const BUGLE_SHARE_TEXT="Alright, fuckers. Another week, another Pregame Bugle. Issue '+d["serial"]+'. '+d["label"]+'.";')
    src=re.sub(r"url.searchParams.set\('issue','[^']*'\)",lambda m:"url.searchParams.set('issue','"+d["serial"]+"-"+max(c["number"] for c in cards)+"')",src,count=1)
    path.write_text(src)
    # Synchronize current headline metadata without removing the established archive or portraits.
    meta_path=ROOT/"data/hq-issue.json"
    if meta_path.exists():
        metadata=json.loads(meta_path.read_text())
        year = re.search(r"\b20\d\d\b",d["date"])
        week = re.search(r"week\s+(\d+)",d["label"],re.I)
        if year and week:
            if int(year[0]) != metadata.get("year",2026):
                metadata["archive"] = []
            metadata["year"] = int(year[0])
            for c in cards:
                n = int(c["number"])
                url = c["url_home"].removeprefix("./")
                if not any(row["n"] == n or row["url"] == url for row in metadata.get("archive",[])):
                    metadata.setdefault("archive",[]).append(dict(n=n,w=int(week[1]),title=c["title"],
                        byline=c["sub"],url=url,image=c["image_home"].removeprefix("./")))
        metadata.update(label=d["label"], serial=d["serial"], date=d["date"], cards=[{
            "n":int(c["number"]), "title":c["title"], "sub":c["sub"],
            "url":c["url_home"].removeprefix("./"), "image":c["image_home"].removeprefix("./")
        } for c in cards])
        from reader import prepare_reader
        prepare_reader(metadata,ROOT)
        meta_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+"\n")
if __name__=="__main__":
    sync()
