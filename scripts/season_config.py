"""Read the League HQ season configuration shared with the browser."""
import json
from pathlib import Path

_ROOT = Path(__file__).resolve().parents[1]
_SOURCE = (_ROOT / "config" / "active-season.js").read_text(encoding="utf-8").strip()
SEASON = json.loads(_SOURCE.removeprefix("window.APSeason = Object.freeze(").removesuffix(");"))
LEAGUE_ID = SEASON["leagueId"]


def verify_league(league, rosters):
    """Reject snapshots from a different league or unapproved configuration."""
    settings = league["settings"]
    scoring = league["scoring_settings"]
    actual = {
        "year": int(league["season"]),
        "leagueId": league["league_id"],
        "franchises": league["total_rosters"],
        "divisions": len({roster["settings"].get("division") for roster in rosters} - {None}),
        "flex": league["roster_positions"].count("FLEX"),
        "receptionPoints": scoring["rec"],
        "passingTouchdownPoints": scoring["pass_td"],
        "rushingTouchdownPoints": scoring["rush_td"],
        "playoffStartWeek": settings["playoff_week_start"],
        "playoffTeams": settings["playoff_teams"],
    }
    mismatches = [f"{key}: expected {SEASON[key]}, got {value}"
                  for key, value in actual.items() if value != SEASON[key]]
    if len(rosters) != SEASON["franchises"]:
        mismatches.append(f"expected {SEASON['franchises']} active rosters, got {len(rosters)}")
    if mismatches:
        raise ValueError("Season settings do not match: " + "; ".join(mismatches))
