#!/usr/bin/env python3
"""Counts visitors per page from the site's nginx access log, and how many of them go on to the office and the guide.

A visitor is one device: the address and the browser together, kept only as a hash in memory. Known bots are
removed. The numbers are approximate. No address is ever printed.

Only full page loads count. Moving from one «الشروحات» page to another inside the site loads no new page, so
those moves are not seen; arriving on a page, and every move to or from the home page, the office and the guide, are.

Run it on the server, where the log is, from this repo:

    ssh contabo-root "python3 - --from 2026-12-11 --to 2026-12-26" < scripts/count-visitors.py

Every link the site itself makes to a product says where it sits (`/guide?from=line`), and the last table counts
those, so a week after a change it shows which place sends people.

Without dates it counts the whole log. Other log files (rotated ones too, .gz included) go after the options.
"""
import argparse
import gzip
import hashlib
import re
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta

DEFAULT_LOG = "/www/wwwlogs/7lol.online.log"

LINE = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) \S+ "([^"]*)" "([^"]*)"')
BOT = re.compile(
    r"bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|whatsapp|telegram|preview|curl|wget|"
    r"python|go-http|headless|lighthouse|pingdom|uptime|monitor|scan|okhttp|axios|node-fetch|undici|java/|libwww|"
    r"httpclient|http_request|feedfetcher|datadog|zgrab|masscan|nmap|postman|insomnia|scrapy|phantomjs|puppeteer|"
    r"playwright|chrome-lighthouse|google-inspectiontool|bingpreview|yandex|baidu|petal|semrush|ahrefs|mj12|dotbot|"
    r"bytedance|gptbot|claude|anthropic|perplexity|ccbot|amazonbot|applebot|duckduck|archive\.org|site-check",
    re.I,
)
PHONE = re.compile(r"Mobile|Android|iPhone|iPad|iPod", re.I)
FACEBOOK_APP = re.compile(r"FBAN|FBAV|FB_IAB|Instagram", re.I)
FACEBOOK_REF = re.compile(r"//([a-z0-9.-]+\.)?(facebook\.com|fb\.com|fb\.me|instagram\.com)", re.I)
PLACE = re.compile(r"[?&]from=([a-z-]{1,24})(?:&|$)")
ASSET = re.compile(r"\.[a-z0-9]{2,12}$", re.I)
SKIP = ("/api/", "/_next/", "/admin", "/.well-known/", "/cdn-cgi/", "/wp-")


def page_of(target: str):
    """The page a request is for, or None when it is a file, an API call, the admin, or the site's own
    background fetch of a page (`_rsc`: the links a page shows are fetched ahead, before anyone opens them)."""
    path, _, query = target.partition("?")
    if "_rsc=" in query:
        return None
    path = path.split("#", 1)[0]
    if len(path) > 1:
        path = path.rstrip("/")
    if not path.startswith("/") or ASSET.search(path):
        return None
    if any(path.startswith(p) or path + "/" == p for p in SKIP):
        return None
    return path


def day_marks(first, last):
    """The days asked for, as a line of the log writes them ("[26/Dec/2026"), or None when one end is open. Looking for
    them first skips the other days' lines without reading them: the log holds months, and a week is a small part."""
    if not (first and last):
        return None
    return {(first + timedelta(days=n)).strftime("[%d/%b/%Y") for n in range((last - first).days + 1)}


def read(paths, first, last):
    marks = day_marks(first, last)
    pages = defaultdict(set)       # page -> devices
    phones = set()                 # devices on a phone or tablet
    from_fb = defaultdict(set)     # page -> devices that came to it from Facebook or Instagram
    seen = defaultdict(set)        # device -> pages
    places = defaultdict(set)      # (page, place on the site that sent them) -> devices
    days = set()
    for path in paths:
        opener = gzip.open if path.endswith(".gz") else open
        with opener(path, "rt", encoding="utf-8", errors="replace") as log:
            for line in log:
                if marks is not None:
                    at = line.find("[")
                    if line[at:at + 12] not in marks:
                        continue
                m = LINE.match(line)
                if not m:
                    continue
                ip, when, method, target, status, referer, agent = m.groups()
                if method != "GET" or status not in ("200", "304"):
                    continue
                if not agent or agent == "-" or BOT.search(agent):
                    continue
                page = page_of(target)
                if page is None:
                    continue
                try:
                    day = datetime.strptime(when.split(":", 1)[0], "%d/%b/%Y").date()
                except ValueError:
                    continue
                if (first and day < first) or (last and day > last):
                    continue
                days.add(day)
                device = hashlib.sha1((ip + "|" + agent).encode()).digest()[:10]
                pages[page].add(device)
                seen[device].add(page)
                sent = PLACE.search(target.split("#", 1)[0])
                if sent:
                    places[(page, sent.group(1))].add(device)
                if PHONE.search(agent):
                    phones.add(device)
                if FACEBOOK_APP.search(agent) or FACEBOOK_REF.search(referer) or "fbclid=" in target:
                    from_fb[page].add(device)
    return pages, phones, from_fb, seen, places, days


def share(part: int, whole: int) -> str:
    return f"{100 * part / whole:5.1f}%" if whole else "    -"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("logs", nargs="*", default=[DEFAULT_LOG])
    ap.add_argument("--from", dest="first", type=date.fromisoformat, help="first day, YYYY-MM-DD")
    ap.add_argument("--to", dest="last", type=date.fromisoformat, help="last day, YYYY-MM-DD")
    ap.add_argument("--top", type=int, default=20, help="how many pages to list")
    args = ap.parse_args()

    pages, phones, from_fb, seen, places, days = read(args.logs, args.first, args.last)
    if not days:
        sys.exit("No page views in that period.")
    everyone = set(seen)
    print(f"Period: {min(days)} to {max(days)} ({len(days)} days). Visitors: {len(everyone):,} "
          f"(a visitor = one device; bots removed; approximate).")
    print(f"On a phone or tablet: {share(len(everyone & phones), len(everyone)).strip()}\n")

    print(f"{'page':<58}{'visitors':>9}{'phone':>8}{'Facebook':>10}")
    for page, devices in sorted(pages.items(), key=lambda kv: -len(kv[1]))[: args.top]:
        print(f"{page[:56]:<58}{len(devices):>9,}{share(len(devices & phones), len(devices)):>8}"
              f"{share(len(from_fb[page]), len(devices)):>10}")
    lab = set().union(*(d for p, d in pages.items() if p == "/lab" or p.startswith("/lab/")))
    print(f"{'/lab and every topic under it':<58}{len(lab):>9,}{share(len(lab & phones), len(lab)):>8}\n")

    def went(start: str, *targets: str):
        people = pages.get(start, set())
        if not people:
            return
        print(f"Of every 100 visitors of {start} ({len(people):,}):")
        alone = sum(1 for d in people if seen[d] == {start})
        print(f"  {share(alone, len(people)).strip():>6} opened nothing else")
        for target in targets:
            print(f"  {share(len(people & pages.get(target, set())), len(people)).strip():>6} also opened {target}")

    pages["any topic"] = set().union(*(d for p, d in pages.items() if p.startswith("/lab/")))
    went("/", "/office", "/guide", "/lab", "any topic", "/work", "/start")
    went("/office", "/guide", "/")
    went("/guide", "/office")
    # the site's own links carry ?from=<place>: line (above the header), home (its three doors), home-end (lower on it),
    # office (the card in the office page), topic and topic-end (in a topic), work, about, header (the header's button)
    if places:
        print("Sent by the site's own links (visitors, by the place the link sits in):")
        for (page, place), devices in sorted(places.items(), key=lambda kv: (kv[0][0], -len(kv[1]))):
            print(f"  {page:<40}{place:<12}{len(devices):>7,}")
    topics = [p for p in pages if p.startswith("/lab/")]
    readers = set().union(*(pages[p] for p in topics)) if topics else set()
    if readers:
        print(f"Of every 100 visitors of a topic under /lab ({len(readers):,}):")
        for target in ("/office", "/guide", "/"):
            print(f"  {share(len(readers & pages.get(target, set())), len(readers)).strip():>6} also opened {target}")


if __name__ == "__main__":
    main()
