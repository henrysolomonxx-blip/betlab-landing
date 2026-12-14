# Invitational data (edited by hand)

`roster.json` is the only place a capper's public details live. Nothing about
a capper shows on betlab.us/invitational unless it is written here (apart from
their BetLab display name and tournament numbers, which come from the app).

```json
{
  "launched": false,              // true once the app is open to everyone: buttons become "Play free"
  "starts_day": "2026-12-29",     // shown before the first standings exist
  "ends_day": "2027-01-27",
  "cappers": {
    "<BetLab player id>": {       // the id in their card link, betlab.us/c/<id>
      "x": "handle",              // X handle, no @
      "bio": "One or two lines, approved by the capper.",
      "sports": ["NBA", "NFL"],
      "photo": "/inv-data/photos/handle.jpg",   // a file in this repo, or an https address
      "links": [{ "label": "Website", "url": "https://example.com" }]   // up to 3, https only
    }
  },
  "updates": [{ "date": "2026-12-29", "title": "Opening day", "text": "…", "url": "https://x.com/…", "link_label": "The thread" }]
}
```

This repository is public: never put an email, a real name the capper hasn't
approved, or anything private in these files.
