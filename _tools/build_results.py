"""Build a Velox 1 results page (box score + Race Replay) for one meet.

Inputs: the Velox app backup JSON for the meet, plus official times typed in from
the timing company's PDF (TIMES below). Output: <site>/race-roulette-2-results.html.

Usage (from the website folder):
    python3 -I _tools/build_results.py "<path to Velox backup .json>" .

This folder starts with an underscore, so GitHub Pages does not publish it.
"""
import html
import json
import sys

backup, site = sys.argv[1], sys.argv[2]
d = json.load(open(backup))
v = d['history'][0]['division']
A = {a['id']: a['name'] for a in v['athletes']}
T = {t['id']: t['color'] for t in v['teams']}
SCORING = v['format']['scoring']
PEN = {k: p['points'] for k, p in v['format']['penalties'].items()}
PEN_LABEL = {'false-start': 'False start', 'lane': 'Lane violation', 'baton': 'Baton violation',
             'obstruction': 'Obstruction', 'selection-clock': 'Selection clock'}

# Official times from Fast Feet Timing PDF (10-17-26 Results Velox 1.pdf), keyed by event then team.
TIMES = {
    '600m':  {'Orange': '1:36.60', 'Green': '1:41.82', 'Yellow': '1:49.37', 'Royal': '1:54.96', 'Purple': '2:58.66'},
    '500m':  {'Royal': '1:31.17', 'Green': '1:40.40', 'Yellow': '1:54.69', 'Purple': '2:06.03', 'Orange': '2:11.74'},
    '150m':  {'Orange': '18.21', 'Purple': '19.16', 'Royal': '19.60', 'Yellow': '20.75', 'Green': '21.40'},
    '100m':  {'Green': '11.46', 'Orange': '13.20', 'Yellow': '13.74', 'Royal': '14.22', 'Purple': '14.56'},
    '400m':  {'Green': '1:00.42', 'Purple': '1:09.37', 'Orange': '1:09.41', 'Royal': '1:12.56', 'Yellow': '1:14.18'},
    '2km':   {'Royal': '6:45.70', 'Orange': '7:33.01', 'Purple': '7:43.27', 'Yellow': '7:44.86', 'Green': '7:48.04'},
    '300m':  {'Royal': '42.45', 'Purple': '43.05', 'Orange': '43.56', 'Green': '48.83', 'Yellow': '52.52'},
    '4x200': {'Orange': '1:41.08', 'Green': '1:45.92', 'Royal': '1:49.07', 'Yellow': '1:55.36', 'Purple': '2:03.73'},
}
LABEL = {'4x200': '4<span class="rs-x">x</span>200m Relay'}   # lowercase x, the way relays are written
SHORT = {'4x200': 'Relay'}

NAME_OVERRIDES = {'E Hunt': 'E. Hunt'}


def short_name(full):
    if full in NAME_OVERRIDES:
        return NAME_OVERRIDES[full]
    parts = full.split()
    if len(parts) == 1:
        return parts[0]
    return f"{' '.join(parts[:-1])} {parts[-1][0].upper()}."


def ordinal(n):
    return {1: '1st', 2: '2nd', 3: '3rd'}.get(n, f'{n}th')


def fmt_pts(n):
    return f'+{n}' if n > 0 else ('&minus;' + str(-n) if n < 0 else '0')


def chip(team):
    return f'<span class="rs-chip rs-team-{team.lower()}" aria-hidden="true"></span>'


events = [e for e in v['events'] if not e.get('dropped')]
teams = [T[t['id']] for t in v['teams']]
per_event = {t: [] for t in teams}
event_blocks = []
leaders = []
running = {t: 0 for t in teams}

for i, e in enumerate(events, 1):
    name = e['name']
    is_relay = e.get('relay')
    rows = []
    for r in sorted(e['result'], key=lambda r: r['place']):
        team = T[r['teamId']]
        base = SCORING[r['place'] - 1]
        pen = sum(PEN[p] for p in r['penalties'])
        pts = base - pen
        per_event[team].append(pts)
        running[team] += pts
        note = ''
        if r['penalties']:
            counts = {}
            for p in r['penalties']:
                counts[p] = counts.get(p, 0) + 1
            tags = []
            for p, n in counts.items():
                prefix = f'<span class="rs-pen-count">{n}x</span> ' if (p == 'false-start' or n > 1) else ''
                tags.append(f'<span class="rs-pen">{prefix}{PEN_LABEL[p]} &minus;{PEN[p] * n}</span>')
            note = ' '.join(tags)
        runners = [short_name(A[x]) for x in e['runners'][r['teamId']]]
        who = ('<span class="rs-sep">, </span>'.join(f'<span class="rs-runner">{html.escape(n)}</span>' for n in runners)) if is_relay else html.escape(runners[0])
        time = TIMES[name][team]
        rows.append(
            f'''                    <tr class="{'rs-win' if r['place'] == 1 else ''}">
                        <td class="rs-place">{ordinal(r['place'])}</td>
                        <td class="rs-name">{who}<span class="rs-name-team">{chip(team)}{team}</span>{note}</td>
                        <td class="rs-team">{chip(team)}{team}</td>
                        <td class="rs-time">{time}</td>
                        <td class="rs-pts{' rs-neg' if pts < 0 else ''}">{fmt_pts(pts)}</td>
                    </tr>''')
    top = max(running.values())
    leaders.append([t for t in teams if running[t] == top])
    head = 'Team' if is_relay else 'Athlete'
    title = LABEL.get(name, name)
    event_blocks.append(f'''            <div class="rs-event" data-reveal>
                <div class="rs-event-head">
                    <span class="rs-event-num">Event {i}</span>
                    <h3 class="rs-event-name">{title}{' <span class="rs-finale">Relay Finale</span>' if is_relay else ''}</h3>
                </div>
                <div class="rs-table-wrap">
                <table class="rs-table">
                    <thead><tr><th>Place</th><th>{'Runners' if is_relay else head}</th><th>Team</th><th class="rs-time">Time</th><th class="rs-pts">Pts</th></tr></thead>
                    <tbody>
{chr(10).join(rows)}
                    </tbody>
                </table>
                </div>
            </div>''')

totals = {t: sum(per_event[t]) for t in teams}
order = sorted(teams, key=lambda t: -totals[t])
# Inverted standings: one row per event, one column per team (final finish order)
team_heads = ''.join(f'<th class="rs-tcol"><span class="rs-th-team">{chip(t)}{t}</span></th>' for t in order)


def standings_rows(mode):
    rows = []
    run = {t: 0 for t in teams}
    for i, e in enumerate(events):
        vals = {}
        for t in teams:
            run[t] += per_event[t][i]
            vals[t] = run[t] if mode == 'running' else per_event[t][i]
        top = max(vals.values())
        cells = []
        for t in order:
            val = vals[t]
            cls = []
            if val == top:
                cls.append('rs-lead')
            elif val < 0 and mode != 'running':
                cls.append('rs-neg')
            if mode == 'running':
                txt = str(val) if val >= 0 else '&minus;' + str(-val)
            else:
                txt = fmt_pts(val)
            cells.append('<td class="' + ' '.join(cls) + '">' + txt + '</td>')
        label = SHORT.get(e['name'], e['name'])
        rows.append('                        <tr><th scope="row" class="rs-ev"><span class="rs-ev-num">'
                    + str(i + 1) + '</span>' + label + '</th>' + ''.join(cells) + '</tr>')
    return '\n'.join(rows)


final_cells = ''.join(
    '<td class="' + ('rs-lead' if t == order[0] else '') + '">' + str(totals[t]) + '</td>' for t in order)
running_after = []
_run = {t: 0 for t in teams}
for i in range(len(events)):
    for t in teams:
        _run[t] += per_event[t][i]
    running_after.append(dict(_run))
chart_data = {
    'events': [SHORT.get(e['name'], e['name']) for e in events],
    'teams': [{'name': t, 'key': t.lower(), 'scores': [r[t] for r in running_after]} for t in order],
}

champ = order[0]
n_athletes = len({a for e in events for ids in e['runners'].values() for a in ids})

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':
    new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    }})(window,document,'script','dataLayer','GTM-KCJG62RX');</script>
    <!-- End Google Tag Manager -->
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Race Roulette No. 2 Results - Velox 1</title>
    <meta name="description" content="Full results from Velox 1 Race Roulette No. 2 on October 17, 2026 in Atlanta: team standings, event-by-event points and official times.">
    <link rel="stylesheet" href="styles.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,800;1,800;1,900&family=Roboto:wght@400;700&family=Roboto+Mono:wght@400;700&display=swap" rel="stylesheet">
</head>
<body class="results-page">
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KCJG62RX"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->
    <!-- Header -->
    <header class="page-header">
        <div class="header-container">
            <a href="index.html" class="header-logo">
                <img src="./images/logo_flat_.svg.svg" alt="Velox 1 Logo" class="header-logo-img">
            </a>
            <nav class="nav" role="navigation" aria-label="Main navigation">
                <div class="nav-menu" id="nav-menu">
                    <a href="index.html" class="nav-link">Home</a>
                    <a href="format.html" class="nav-link">Format</a>
                    <a href="schedule.html" class="nav-link active">Events</a>
                    <a href="contact.html" class="nav-link">Contact</a>
                    <button class="nav-cta" type="button" id="nav-stay-updated">Stay Updated</button>
                </div>
                <button class="nav-toggle" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="nav-menu">
                    <div class="hamburger"></div>
                </button>
            </nav>
        </div>
    </header>

    <main class="rs-main">
        <!-- Results header -->
        <section class="rs-hero">
            <div class="rs-container">
                <a href="schedule.html#race-roulette-2-recap" class="rs-back">&larr; Back to the recap</a>
                <p class="rs-eyebrow">Final Results &nbsp;&bull;&nbsp; October 17, 2026 &nbsp;&bull;&nbsp; Cheney Stadium, Atlanta, GA</p>
                <h1 class="rs-title">Race Roulette No. 2</h1>
                <div class="rs-stats">
                    <div class="rs-stat"><span class="rs-stat-num">{n_athletes}</span><span class="rs-stat-label">Athletes</span></div>
                    <div class="rs-stat"><span class="rs-stat-num">{len(teams)}</span><span class="rs-stat-label">Teams</span></div>
                    <div class="rs-stat"><span class="rs-stat-num">{len(events)}</span><span class="rs-stat-label">Events</span></div>
                    <div class="rs-stat"><span class="rs-stat-num">{sum(1 for a, b in zip(leaders, leaders[1:]) if a != b)}</span><span class="rs-stat-label">Lead Changes</span></div>
                </div>
            </div>
        </section>

        <!-- Race Replay -->
        <section class="rs-section rs-section--replay">
            <div class="rs-container">
                <div class="rr" id="rr" role="region" aria-label="Race Replay: team standings after each event, played back as a race">
                    <div class="rr-head">
                        <div class="rr-title">
                            <img class="rr-logo" src="./images/logo_flat_.svg.svg" alt="">
                            <span class="rr-divider" aria-hidden="true"></span>
                            <h2>Race Replay</h2>
                            <span class="rr-flash" id="rr-flash">Lead Change</span>
                        </div>
                        <div class="rr-tag" aria-live="polite">
                            <span class="rr-tag-top" id="rr-tag-top"></span>
                            <span class="rr-tag-main" id="rr-tag-main"></span>
                        </div>
                    </div>
                    <div class="rr-body">
                        <div class="rr-rows" id="rr-rows"></div>
                    </div>
                    <div class="rr-foot">
                        <div class="rr-controls">
                            <button class="rr-btn rr-play" id="rr-play" type="button">Pause</button>
                            <button class="rr-btn rr-nav" id="rr-prev" type="button" aria-label="Previous event">&larr;</button>
                            <button class="rr-btn rr-nav" id="rr-next" type="button" aria-label="Next event">&rarr;</button>
                        </div>
                        <div class="rr-steps" id="rr-steps"></div>
                        <div class="rr-meet">Race Roulette No. 2<br>Oct 17, 2026</div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Final standings -->
        <section class="rs-section">
            <div class="rs-container">
                <div class="rs-section-head" data-reveal>
                    <h2 class="rs-section-title">Final Standings</h2>
                    <p class="rs-section-sub">Events in the order they were drawn. <span class="rs-lead-key">Teal</span> <span class="rs-view-text" data-view="running">marks the leader.</span><span class="rs-view-text" data-view="per-event" hidden>marks the top score in each event.</span> <span class="rs-champ-note">{chip(champ)}Team {champ} wins with {totals[champ]} points.</span></p>
                </div>
                <div class="rs-toggle" role="group" aria-label="Standings view" data-reveal>
                    <button type="button" class="rs-toggle-btn is-active" data-view="running" aria-pressed="true">Running Total</button>
                    <button type="button" class="rs-toggle-btn" data-view="per-event" aria-pressed="false">Points per Event</button>
                </div>
                <div class="rs-table-wrap" data-reveal>
                <table class="rs-table rs-standings" data-view="running" style="--rs-teams: {len(teams)}">
                    <caption class="rs-sr">Running team score after each event</caption>
                    <thead><tr><th class="rs-ev">After</th>{team_heads}</tr></thead>
                    <tbody>
{standings_rows('running')}
                    </tbody>
                    <tfoot><tr><th scope="row" class="rs-ev">Final</th>{final_cells}</tr></tfoot>
                </table>
                <table class="rs-table rs-standings" data-view="per-event" style="--rs-teams: {len(teams)}" hidden>
                    <caption class="rs-sr">Team points scored in each event</caption>
                    <thead><tr><th class="rs-ev">Event</th>{team_heads}</tr></thead>
                    <tbody>
{standings_rows('per-event')}
                    </tbody>
                    <tfoot><tr><th scope="row" class="rs-ev">Total</th>{final_cells}</tr></tfoot>
                </table>
                </div>
            </div>
        </section>

        <!-- Event by event -->
        <section class="rs-section rs-section--events">
            <div class="rs-container">
                <div class="rs-section-head" data-reveal>
                    <h2 class="rs-section-title">Event by Event</h2>
                    <p class="rs-section-sub">Each event was revealed at random, one at a time. Every team picked one athlete to run it.</p>
                </div>
{chr(10).join(event_blocks)}
            </div>
        </section>

        <!-- Scoring key + credit -->
        <section class="rs-section rs-section--key">
            <div class="rs-container">
                <div class="rs-key" data-reveal>
                    <div>
                        <h3 class="rs-key-title">How Points Work</h3>
                        <p class="rs-key-text">1st +{SCORING[0]} &nbsp;&bull;&nbsp; 2nd +{SCORING[1]} &nbsp;&bull;&nbsp; 3rd +{SCORING[2]} &nbsp;&bull;&nbsp; 4th +{SCORING[3]} &nbsp;&bull;&nbsp; 5th &minus;{-SCORING[4]}</p>
                        <p class="rs-key-text">Penalties: false start &minus;{PEN['false-start']}. Lane, baton and obstruction violations &minus;{PEN['lane']}.</p>
                        <p class="rs-key-text"><a href="format.html" class="rs-link">Learn how Race Roulette works</a></p>
                    </div>
                    <div>
                        <h3 class="rs-key-title">Official Timing</h3>
                        <p class="rs-key-text">Times by <a href="https://fastfeet.us" class="rs-link" target="_blank" rel="noopener noreferrer">Fast Feet Timing</a>. Points and standings by Velox 1.</p>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <!-- Footer -->
    <footer class="page-footer">
        <div class="container">
            <div class="footer-content">
                <img src="./images/logo_flat_.svg.svg" alt="Velox 1 Logo" class="footer-logo-img">
                <div class="footer-links">
                    <a href="index.html">Home</a>
                    <a href="format.html">Format</a>
                    <a href="schedule.html">Events</a>
                    <a href="contact.html">Contact</a>
                </div>
            </div>
            <div class="footer-bottom">
                <p class="footer-copyright">&copy; 2025 Velox 1. All rights reserved.</p>
            </div>
        </div>
    </footer>

    <!-- Modal for Stay Updated Form -->
    <div class="modal-overlay" id="stay-updated-modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">Be First to Updates</h3>
                <button class="modal-close" id="modal-close" aria-label="Close modal">&times;</button>
            </div>
            <div class="modal-body">
                <p class="modal-subtitle">Get notified about future events and league updates</p>
                <form class="modal-form" id="modal-stay-updated-form" action="https://formspree.io/f/xrblajqg" method="POST">
                    <div class="form-group">
                        <label for="modal-name" class="form-label">Name</label>
                        <input type="text" id="modal-name" name="name" class="form-input" placeholder="Your Name" required>
                    </div>
                    <div class="form-group">
                        <label for="modal-email" class="form-label">Email</label>
                        <input type="email" id="modal-email" name="email" class="form-input" placeholder="Your Email" required>
                    </div>
                    <div class="form-group">
                        <label for="modal-zipcode" class="form-label">Zip Code <span class="field-optional">(Optional)</span></label>
                        <input type="text" id="modal-zipcode" name="zipcode" class="form-input" placeholder="Your Zip Code" inputmode="numeric" pattern="[0-9]{{5}}" maxlength="5">
                    </div>
                    <button type="submit" class="modal-submit-button">Stay Updated</button>
                </form>
            </div>
        </div>
    </div>

    <script id="rs-chart-data" type="application/json">{json.dumps(chart_data)}</script>
    <script src="results.js"></script>
    <script src="Script.js"></script>
</body>
</html>
'''
open(f'{site}/race-roulette-2-results.html', 'w').write(page)
print('totals', totals, 'athletes', n_athletes, 'leaders', leaders)
