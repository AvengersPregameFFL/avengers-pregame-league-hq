#!/usr/bin/env python3
"""Save official Sleeper results after a completed season."""
import json
from pathlib import Path
from urllib.request import urlopen

from season_config import LEAGUE_ID, SEASON, verify_league


def get(suffix=""):
    with urlopen("https://api.sleeper.app/v1/league/" + LEAGUE_ID + suffix, timeout=30) as response:
        return json.load(response)


def main():
    league = get()
    rosters = get("/rosters")
    verify_league(league, rosters)
    if league["status"] != "complete":
        raise SystemExit("The active Sleeper season is still open.")
    bracket = get("/winners_bracket")
    finals = [match for match in bracket if match.get("p") == 1 and match.get("w") is not None]
    if len(finals) != 1:
        raise SystemExit("Sleeper has not published a unique championship winner.")
    archive = {
        "league": league,
        "rosters": rosters,
        "users": get("/users"),
        "winners_bracket": bracket,
        "champion_roster_id": finals[0]["w"],
    }
    root = Path(__file__).resolve().parents[1]
    target = root / "data" / "seasons" / str(SEASON["year"]) / "final-results.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        with target.open("x", encoding="utf-8") as output:
            output.write(json.dumps(archive, indent=2) + "\n")
    except FileExistsError:
        raise SystemExit(f"Archive already exists: {target}") from None
    print(f"Archived {SEASON['year']} season: {target}")


if __name__ == "__main__":
    main()
