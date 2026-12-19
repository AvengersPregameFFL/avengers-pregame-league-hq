"""Build the Pages artifact after the Bugle sync. Source index.html stays intact in Git."""
from pathlib import Path
import json
import re
import subprocess
from sync_bugle_home import issue
ROOT=Path(__file__).resolve().parents[1]

def patch_once(text, old, new):
    if text.count(old)!=1:
        raise ValueError('Unexpected Classic markup at '+old[:65])
    return text.replace(old,new)

def classic(source):
    # league-share.js already owns the header action. Drop its broken duplicate.
    source=re.sub(r'<script id="league-hq-share-ios-v1">.*?</script>', '', source, count=1, flags=re.S)
    # Keep hash routes/bookmarks, game detail modals, notifications and story links intact.
    source=patch_once(source,'<body>', '''<body><a href="./index.html#home" style="display:block;text-align:center;font:700 16px system-ui;padding:14px;background:#111e33;color:#ffda61">Return to League HQ</a>''')
    source=patch_once(source,"function state(t){var s=scenarios", """function state(t){
      if(ready && remaining===0){
        const place=projected.findIndex(x=>x.id===t.id);
        return place<0?['Eliminated','ap-out']:['Final seed #'+(place+1),'ap-clinch'];
      }
      var s=scenarios""")
    source=patch_once(source,"if(pending.length){var box=node('div','fantasy-match');box.appendChild(node('h3','','NOT YET PAIRED'));pending.forEach(function(r){var o=owners[r.roster_id]||{};box.appendChild(node('p','',o.team||'Roster '+r.roster_id))});out.appendChild(box)}", """if(pending.length){
      const list=pending.filter(r=>!filter||String(r.roster_id)===String(filter));
      const officialByes=window.APFirstRoundByes||[];
      const isBye=r=>Number(w)===15&&officialByes.includes(Number(r.roster_id));
      for(const [label,group] of [['FIRST-ROUND BYES',list.filter(isBye)],[Number(w)>=15?'NO SCHEDULED GAME':'NOT YET PAIRED',list.filter(r=>!isBye(r))]]){
        if(!group.length)continue;
        var box=node('div','fantasy-match');box.appendChild(node('h3','',label));
        group.forEach(function(r){var o=owners[r.roster_id]||{};box.appendChild(node('p','',o.team||o.name||'Roster '+r.roster_id))});out.appendChild(box)
      }
    }""")
    source=patch_once(source,"Championship odds and upset forecasts withheld until a validated predictive model is available.","Championship estimates and model results are available in League HQ under Bracket.")
    source=patch_once(source,'7 straight wins</div></a><a class="hp-stat hp-stat-link" href="#snapshot-points"','Checking record…</div></a><a class="hp-stat hp-stat-link" href="#snapshot-points"')
    source=patch_once(source,'2,069.34 PF</div>','Checking points…</div>')
    source=source.replace('service-worker.js?v=201','service-worker.js?v=202')
    source=source.replace('live-sync.js?v=121-verified-pickem','live-sync.js?v=122-final-seeds')
    return source

def bye_ids(snapshot):
    # Apply the same two-per-division plus one at-large format as the league bracket.
    teams=snapshot['rosters']
    if len(teams)!=8 or any(sum(t['settings'][k] for k in ('wins','losses','ties'))<14 for t in teams):
        return []
    def rank(t):
        s=t['settings']
        return (-2*s['wins']-s['ties'],-100*s['fpts']-s['fpts_decimal'],t['roster_id'])
    groups=[sorted([t for t in teams if t['settings']['division']==d],key=rank) for d in (1,2)]
    if not all(len(g)==4 for g in groups):
        return []
    top=[t for g in groups for t in g[:2]]+[min([t for g in groups for t in g[2:]],key=rank)]
    return [t['roster_id'] for t in sorted(top,key=rank)[:3]]

def portraits(source):
    anchors=('Dakota','Mike','Travis','Aaron','Allysa','Hunter','Jake','Nick')
    result={}
    for index,coach in enumerate(anchors,1):
        tag=source.split('id="coach-'+coach+'" data-coach-design=',1)[1].split('</section>',1)[0]
        src=re.search(r'<img src="([^"]+)"',tag)[1]
        if not src.startswith(('./assets/','https://d2ol7oe51mr4n9.cloudfront.net/')):
            raise ValueError('Review portrait URL for '+coach)
        result[index]=src
    if len(set(result.values()))!=8:
        raise ValueError('Every coach needs a unique portrait')
    return result

def run():
    data=issue()
    subprocess.run(["node", str(ROOT/'scripts/bugle_covers.mjs')], check=True)
    sizes=json.loads((ROOT/'hq/covers/sizes.json').read_text())
    archive=json.loads((ROOT/'hq/editions.json').read_text())
    for story in archive:
        story.update(sizes.get(str(story['n']),{}))
    cards=[dict(n=int(c['number']),title=c['title'],sub=c['sub'],image=c['image_home'][2:],url=c['url_home'][2:]) for c in data['cards']]
    (ROOT/'data/hq-issue.json').write_text(json.dumps(dict(portraits=portraits((ROOT/'index.html').read_text()),archive=archive,cards=cards,label=data['label'],serial=data['serial'],date=data['date'])))
    original=ROOT/'index.html'
    source=classic(original.read_text())
    byes=bye_ids(json.loads((ROOT/'data/standings-daily.json').read_text()))
    source=source.replace('<head>','<head><script>window.APFirstRoundByes='+json.dumps(byes)+'</script>',1)
    (ROOT/'classic.html').write_text(source)
    original.write_text((ROOT/'hq/index.html').read_text().replace('<base href="../">','<base href="./">'))

if __name__=='__main__':
    run()
