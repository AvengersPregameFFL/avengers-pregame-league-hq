"""Keep verified regular-season games and published article links with their season."""
from pathlib import Path
import json
import re
from season_config import SEASON, LEAGUE_ID, franchise_map

DATA = Path(__file__).resolve().parents[1] / "data"

def build_book(final=None):
    def read(filename):
        return json.loads((DATA / filename).read_text(encoding="utf-8"))

    year = SEASON["year"]
    snap = read("standings-daily.json")
    history = read("coach-history.json")
    stop = SEASON["playoffStartWeek"] - 1
    if (str(snap["league"]["league_id"]) != LEAGUE_ID or int(snap["league"]["season"]) != year
            or history["season"] != year or history["through_week"] != stop):
        raise ValueError("Only the same league's completed regular season can be saved")
    # Match each franchise by its entire scoring history, independent of JSON order.
    names, games = {}, []
    for rid in range(1, 9):
        series = [next(r["points"] for r in snap["matchups"][str(w)] if r["roster_id"] == rid)
                  for w in range(1, stop + 1)]
        found = [key for key, c in history["coaches"].items() if [row["points"] for row in c["weeks"]] == series]
        if len(found) != 1:
            raise ValueError("Cannot verify the coach for roster " + str(rid))
        names[rid] = found[0]
    if len(set(names.values())) != 8:
        raise ValueError("Expected eight unique coaches")
    for w in range(1, stop+1):
        rows = snap["matchups"][str(w)]
        pairs = []
        for row in rows:
            rid, mid = row["roster_id"], row["matchup_id"]
            other, = [r for r in rows if r["roster_id"] != rid and r["matchup_id"] == mid]
            if history["coaches"][names[rid]]["weeks"][w-1]["opponent_points"] != other["points"]:
                raise ValueError("Mismatched opponents")
            if rid < other["roster_id"]:
                pairs.append([names[rid], names[other["roster_id"]], round(100*row["points"]), round(100*other["points"])])
        if len(pairs) != 4:
            raise ValueError("Expected four games per week")
        games.append(pairs)
    identities = franchise_map()
    for rid, coach in names.items():
        if identities[str(rid)]['coach'] != coach:
            raise ValueError("The franchise mapping changed")
    bench, optimal = [], []
    try:
        opt = read("optimal-lineups.json")
    except (ValueError,FileNotFoundError):
        opt = {}
    eligible = opt.get('rows',[]) if str(opt.get('league_id')) == LEAGUE_ID else []
    for w in range(1,stop+1):
        entries = {g['roster_id']:g for g in snap['matchups'][str(w)]}
        totals, best = [], []
        for rid in range(1,9):
            g = entries[rid]
            points = g.get('players_points')
            totals.append(sum(round(100*v) for pid,v in points.items() if pid not in g['starters'])
                          if points and g.get('starters') else None)
            rows = [t for t in eligible if t.get('week')==w and t.get('roster_id')==rid
                    and t.get('actual')==g['points'] and isinstance(t.get('optimal'),(int,float))
                    and t['optimal']>=g['points']]
            best.append(round(100*rows[0]['optimal']) if len(rows)==1 else None)
        bench.append(totals)
        optimal.append(best)
    issue = read("hq-issue.json")
    stories = []
    # The Pages build also reads this published list. Include the latest article
    # even when the metadata in the checkout still describes last week's issue.
    try:
        from sync_bugle_home import issue as published
        current = published()
        if str(year) in current["date"]:
            if issue.get("year",2026) != year:
                issue["archive"] = []
            issue.update(year=year,label=current["label"],cards=[
                {"n":int(c["number"]),"url":c["url_home"].removeprefix("./"),"title":c["title"]}
                for c in current["cards"]])
    except (FileNotFoundError,ValueError):
        pass
    if issue.get("year", 2026) == year:
        seen = set()
        label = re.search(r"week\s+(\d+)", issue.get("label",""), re.I)
        for item in issue.get("archive", []) + issue.get("cards", []):
            url, num = item.get("url",""), item.get("n")
            week = item.get("w") or (int(label[1]) if label else None)
            if num and week and num not in seen and re.fullmatch(r"stories/[\w./-]+\.html",url) and ".." not in url:
                stories.append(dict(n=num,w=week,url=url,title=item["title"]))
                seen.add(num)
    contests = read("league-contests.json")
    survivor = contests.get("survivor_champion") or {}
    champion = None
    postseason = []
    if final:
        if str(final["league"]["league_id"]) != LEAGUE_ID or int(final["league"]["season"]) != year:
            raise ValueError("Mismatched final results")
        champion = names[final["champion_roster_id"]]
        for game in final["winners_bracket"]:
            if game.get("w") and game.get("l") and (game["r"] in (1,2) or game.get("p")==1):
                if game["w"] == game["l"] or {game["w"],game["l"]} != {game.get("t1"),game.get("t2")}:
                    raise ValueError("Unpaired playoff result")
                postseason.append([game["r"],names[game["w"]],names[game["l"]]])
        if (sorted(g[0] for g in postseason) != [1,2,2,3]
                or [g[1] for g in postseason if g[0]==3] != [champion]
                or set(g[1] for g in postseason if g[0]==2) != set(next(g for g in postseason if g[0]==3)[1:])):
            raise ValueError("Unconfirmed title")
        semis=[v for g in postseason if g[0]==2 for v in g[1:]]
        wild=next(g for g in postseason if g[0]==1)
        if len(set(semis))!=4 or wild[1] not in semis or wild[2] in semis:
            raise ValueError('Impossible playoff progression')
    return dict(year=year,games=games,champion=champion,postseason=postseason,stories=stories,
                franchises=identities, bench=bench, optimal=optimal, format=SEASON,
                scoring=snap["league"]["scoring_settings"],slots=snap["league"]["roster_positions"],
                survivor=survivor.get("manager") if survivor.get("season")==year else None)

def save_book(final=None):
    output = DATA / "seasons" / str(SEASON["year"])
    output.mkdir(parents=True,exist_ok=True)
    target = output / "yearbook.json"
    if (output / "final-results.json").exists() and not final:
        final = json.loads((output / "final-results.json").read_text())
    content = build_book(final)
    prior=json.loads(target.read_text()) if target.exists() else {}
    if prior.get("champion"):
        raise ValueError("This season has already been sealed")
    if prior.get("year",content["year"])!=content["year"] or len(prior.get('games',[]))>len(content['games']):
        raise ValueError("Refusing to overwrite a different or longer book")
    saved={s["n"]:s for s in prior.get('stories',[])}
    for story in content["stories"]:
        if story["n"] in saved and saved[story["n"]]["url"]!=story["url"]:
            raise ValueError('Story numbers cannot be reassigned')
        saved[story["n"]]=story
    content['stories']=list(saved.values())
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(content,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    tmp.replace(target)
    return target

def refresh_book(league):
    """Called by the existing roster sync, which commits the seasons directory."""
    snapshot = json.loads((DATA / "sleeper-rosters.json").read_text())
    if str(snapshot["league_id"]) != LEAGUE_ID or int(snapshot["season"]) != SEASON["year"]:
        raise ValueError("Wrong roster snapshot")
    bracket = snapshot.get("winners_bracket", [])
    finals = [m for m in bracket if m.get("r") == 3 and m.get("p") == 1 and m.get("w") in (m.get("t1"),m.get("t2")) and m.get("w")]
    final = None
    if league["status"] == "complete" and len(finals)==1:
        final = dict(league=league, winners_bracket=bracket, champion_roster_id=finals[0]["w"])
    try:
        save_book(final)
    except (ValueError,KeyError,StopIteration) as exc:
        # Standings can lag behind the roster sync. Never replace a good snapshot
        # when scores disagree. The next scheduled run checks the inputs again.
        print("Deferring season book update:",type(exc).__name__)

if __name__ == "__main__":
    print(save_book())
