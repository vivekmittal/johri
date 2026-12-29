# Johri — Jewelry Portfolio Tracker

Track your jewelry collection with git as the database. Johri is inspired by [paisa.fyi](https://paisa.fyi) — the application code lives in one repository, and your personal jewelry data lives in a completely separate git repository that only you control.

---

## How it works

```
johri/          ← this repo (the app)
my-jewellery/   ← your repo (your data)
  articles/
    gold-necklace.yaml
    diamond-ring.yaml
  prices.ledger
```

The app reads from your data repo at startup. You commit and push changes to your data repo independently — Johri never touches it automatically.

---

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [Git](https://git-scm.com/)
- [make](https://www.gnu.org/software/make/) (comes pre-installed on macOS and Linux)

---

## Quick start

### 1. Clone the app

```bash
git clone https://github.com/vivekmittal/johri.git
cd johri
```

### 2. Create your data repository

Your jewellery data should live in a separate git repo so it is version-controlled independently of the app.

```bash
# Create the data repo anywhere you like
mkdir ~/my-jewellery
cd ~/my-jewellery
git init

# Scaffold the required directory structure
cd ~/johri
make init DATA_PATH=~/my-jewellery

# Commit the initial structure
cd ~/my-jewellery
git add .
git commit -m "Initial jewellery data"
```

This creates:

```
~/my-jewellery/
├── articles/          ← one YAML file per piece of jewellery
└── prices.ledger      ← metal price history
```

### 3. Start the app

```bash
cd ~/johri
make dev DATA_PATH=~/my-jewellery
```

Open [http://localhost:3000](http://localhost:3000).

---

## Configuration

### Option A — pass the data path directly (simplest)

```bash
make dev  DATA_PATH=~/my-jewellery
make start DATA_PATH=~/my-jewellery   # production build
```

### Option B — use a config file

Copy the example config and edit it:

```bash
cp johri.yaml.example ~/my-jewellery/johri.yaml
```

```yaml
# ~/my-jewellery/johri.yaml
data_path: .          # relative to this file — so "." means ~/my-jewellery
```

Then point `JOHRI_CONFIG` at it:

```bash
make dev JOHRI_CONFIG=~/my-jewellery/johri.yaml
```

You can also just point `JOHRI_CONFIG` directly at the directory:

```bash
make dev JOHRI_CONFIG=~/my-jewellery
```

### Custom port

```bash
make dev DATA_PATH=~/my-jewellery PORT=4000
```

---

## Data format

### Article files — `articles/*.yaml`

Each piece of jewellery is one YAML file in the `articles/` folder. The filename becomes the article's ID.

```yaml
# articles/gold-necklace.yaml

id: gold-necklace
name: Gold Necklace
type:
  - chain
  - pendant
purchase_date: "2024-03-15"
location: "Locker A"          # optional — where it is stored/worn
metals:
  - metal: GOLD
    karat: 22
    weight_grams: 15.5
    purchase_price: 85000     # INR paid for this metal component
notes: "Family heirloom style necklace"
invoice: gold-necklace.pdf    # filename in articles/invoices/ — or set to null for "no bill"
photo: gold-necklace.jpg      # filename in articles/photos/
```

**Multi-metal article example** (Diamond Ring):

```yaml
id: diamond-ring
name: Diamond Solitaire Ring
type:
  - ring
purchase_date: "2023-12-20"
location: "Wearing"
metals:
  - metal: GOLD
    karat: 18
    weight_grams: 4.2
    purchase_price: 25000
  - metal: DIAMOND
    clarity: VVS
    weight_carats: 0.5
    purchase_price: 95000
```

> The article's total purchase price is derived automatically by summing `purchase_price` across all metal components.

#### Supported metals

| Metal    | Required fields                              |
|----------|----------------------------------------------|
| GOLD     | `karat` (24/22/18/14), `weight_grams`        |
| SILVER   | `weight_grams`                               |
| PLATINUM | `purity` (e.g. `95` for 95%), `weight_grams` |
| DIAMOND  | `weight_carats`, optionally `clarity`        |

#### Supported article types

`pendant`, `chain`, `earrings`, `ring`, `coin`, `bracelet`, `bangle`, `necklace`, `anklet`, `nose-pin`

#### `invoice` field

| Value         | Meaning                          |
|---------------|----------------------------------|
| `"file.pdf"`  | Invoice is stored in `articles/invoices/` |
| `null`        | Explicitly marked as "no bill"   |
| _(absent)_    | Not yet tagged                   |

---

### Locations — `locations.yaml`

```yaml
locations:
  - Axis Bank Locker
  - Delhi
  - Home Locker
kinds:              # optional
  Delhi: city
```

Each place has a kind that sets its icon: a name with "locker" or "bank" is a bank locker, "home" is home, "wear" is worn, anything else is a place. Use `kinds:` to override (`bank`, `home`, `worn`, `place` or `city`). A file with only `locations:` works as before, and `kinds:` is kept when Johri rewrites the file.

### Tallies — `tallies.yaml`

Every locker visit saved from the Tally page (`/tally/<place>`) is appended here. The file is created on the first tally.

```yaml
- date: "2026-12-28T09:30:00.000Z"
  location: Axis Bank Locker
  present: [gold-necklace-set, diamond-ring]
  missing: [silver-coin]
  note: Checked with the bank manager   # optional
```

Johri uses it for "last tally" dates per place, "seen 12 Dec" on each piece, and the Needs attention panel (a piece needs a tally if its place was never counted, was last counted over 180 days ago, or the piece was missing last time).

### Price ledger — `prices.ledger`

Tracks historical metal prices. The app uses this to calculate current value and plot value-over-time charts.

```
# Format: P YYYY/MM/DD HH:MM:SS METAL PRICE_PER_UNIT INR

P 2025/06/17 00:00:00 GOLD     10000  INR   # ₹10,000 per gram of 24K gold
P 2025/06/17 00:00:00 SILVER   100    INR   # ₹100 per gram
P 2025/06/17 00:00:00 PLATINUM 3000   INR   # ₹3,000 per gram
P 2025/06/17 00:00:00 DIAMOND  500000 INR   # ₹5,00,000 per carat
```

**Pricing conventions:**
- **GOLD** — price is per gram of 24K gold. Karat articles are scaled: `price × (karat ÷ 24) × weight_grams`
- **SILVER** — price per gram
- **PLATINUM** — price per gram of pure metal, scaled by purity
- **DIAMOND** — price per carat

Add new entries whenever you want to record a price update. Johri uses the most recent entry on or before a given date.

---

## Directory structure (data repo)

```
my-jewellery/
├── johri.yaml               ← optional config file
├── prices.ledger            ← metal price history
└── articles/
    ├── gold-necklace.yaml
    ├── diamond-ring.yaml
    ├── photos/
    │   ├── gold-necklace.jpg
    │   └── diamond-ring.jpg
    └── invoices/
        ├── gold-necklace.pdf
        └── diamond-ring.pdf
```

Photos and invoices are uploaded via the UI and saved here automatically.

---

## Using the UI

### Dashboard

The home page. **Start a tally** comes first: each place that holds pieces, with its piece count, when it was last counted (longest uncounted first) and a button to start. The same list tops the Tallies page. Below it are search, gold and bill figures, attention lists, recent moves and activity. On narrow screens the tabs are behind the menu button.

### Value

- **Current value**: every piece that can be valued, at the latest rate for each metal
- **Total invested**: every piece with a purchase price
- **Gain / loss**: only pieces that have both; **XIRR** also needs a purchase date
- **Rates used**: each metal's rate, its date, and whether it comes from the price ledger or is estimated from purchases, with a warning after 30 days
- **Portfolio value over time**: ends at today's value; pieces with no purchase date are counted on every day
- **Invoice coverage** and **metal distribution**

Rates come from `prices.ledger`. Before a metal's first ledger entry (and for a metal with no entry at all), the rate is estimated from what was paid for pieces. Once a metal is in the ledger, a new purchase does not change other pieces' values. Without a ledger entry it can, so add rates for every metal you hold.

### Articles

Browse all articles as cards. Each card shows the current value, gain/loss %, location, and invoice status.

Click a card to see the detail view:
- Per-metal composition table with **Paid / Now / +/−** columns for each component
- Value-over-time chart with one line per metal (so you can see how gold's contribution moved separately from diamond's)

### Tallies

The **Tallies** tab answers "what was tallied, when and where". **Timeline** (the default, and the same layout used for Activity) shows visits newest first, grouped by day in your time zone, with month headings and a note where more than 30 days passed between tallies; each visit lists every piece checked. **By piece** lists every current piece with its last tallied date and age, place, result and visit count; never-tallied pieces are marked, and you can filter by status, current location and name, or sort by last tallied. A piece's own page has the same history under **Tally history**.

### Cards per row

On the Articles and Locations pages, **Per row** sets how many cards sit in a row (3 to 6, default 5) on wide screens. The choice is remembered in the browser. Narrower screens show 1, 2 or 3; 5 and 6 apply from 1280px wide, with 4 at most below that.

### Adding / editing articles

Click **+ Add Article** on the Articles page, or the pencil icon on any card. The form lets you:
- Set name, type, purchase date, location, notes
- Add one or more metal components, each with its own weight specs and amount paid
- Upload and crop a photo
- Upload an invoice (PDF or image) or mark as "No Bill"

All changes are written directly to your data repository as YAML files.

### Data Editor

The `/editor` page gives you a raw YAML editor for every file in your data repo — useful for bulk edits or fixing prices in the ledger without leaving the browser.

---

## Keeping your data safe

Because your data lives in a separate git repo, you control it completely:

```bash
cd ~/my-jewellery

# See what changed after adding articles via the UI
git diff

# Commit new articles and price updates
git add .
git commit -m "Add gold necklace, update Oct prices"

# Push to a private remote (GitHub, GitLab, etc.)
git remote add origin git@github.com:yourname/my-jewellery.git
git push -u origin main
```

---

## Makefile reference

```
make init   DATA_PATH=<dir>   Scaffold an empty data directory
make dev    DATA_PATH=<dir>   Start dev server with hot reload
make start  DATA_PATH=<dir>   Build and start production server
make build  DATA_PATH=<dir>   Build only
make clean                    Delete the .next build cache
make clean-all                Delete .next and node_modules
```

All targets also accept `JOHRI_CONFIG=<path>` and `PORT=<number>`.

## Commit on save

Set `JOHRI_GIT_COMMIT=1` to commit each UI save in the data repo, and `JOHRI_GIT_PUSH=1` to also push it. The data directory must be a git clone with an upstream branch and a git `user.name`/`user.email` configured.

## Commit messages

Each save becomes one commit: a readable subject, a blank line, then git trailers (`Johri-<Key>: <value>`) in one final paragraph. The Activity page reads the trailers. Older commits without trailers still show, parsed from the diff.

```
Move: Gold Necklace Set, Home Locker -> Axis Bank Locker

Johri-Action: move
Johri-Article: gold-necklace-set
Johri-From: Home Locker
Johri-To: Axis Bank Locker
```

A locker tally looks like this:

```
Tally: Axis Bank Locker, 12 of 13 present

Johri-Action: tally
Johri-Location: Axis Bank Locker
Johri-Present: 12
Johri-Missing: gold-necklace-set
Johri-Note: Checked with the bank manager
```

One save can hold several actions. Each starts with its own `Johri-Action` line, and the subject shows the most important one with ` (+N more)`. Priority: add, delete, move, bill, photo, update, tally, others.

| Action | Subject | Trailers |
| --- | --- | --- |
| add | `Add: <name> at <location>` | Article, To |
| move | `Move: <name>, <from> -> <to>` (or `Place: <name> in <to>`) | Article, From, To (`none` if cleared) |
| bill | `Bill: <name>, <file>` or `Bill: <name>, no bill` | Article, Bill (file or `none`) |
| photo | `Photo: <name>` | Article |
| update | `Update: <name>, <fields>` | Article, Fields |
| delete | `Delete: <name>` | Article |
| prices | `Prices: GOLD, SILVER on 2026-12-28` | Metals |
| tally | `Tally: <place>, <n> of <total> present` (or `all <total> present`) | Location, Present, Missing (one line per missing piece), Note |
| locations | `Locations: add <name>` or `Locations: update list` | Location |
| edit | `Edit: <path>` | Path |

Read them back with `git log --format='%s%n%(trailers)'` or `git interpret-trailers --parse`.
