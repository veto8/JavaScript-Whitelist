<img src="javascript-whitelist.svg" alt="JavaScript Whitelist" width="120">

# JavaScript-Whitelist

A Firefox WebExtension that controls JavaScript per site. JavaScript is off by
default; only whitelisted domains (optionally including wildcard subdomains) may
run it. Also published on AMO as **Whitelist or Blacklist JavaScript**:
<https://addons.mozilla.org/en-US/firefox/addon/whitelist-javascript/>.

## What it does

- JavaScript is blocked on every site by default.
- Whitelist mode: only listed domains may run JavaScript.
- Blacklist mode: listed domains are blocked, everything else may run.
- Wildcard per entry: allow or block all subdomains of a base domain.
- Click the toolbar button to toggle the current site on/off the list.
- Add, remove, clear, import and export entries on the options page.
- Inspect popup (address-bar icon) lists the JavaScript sources and sub-frame
  URLs recorded for the tab and lets you copy any URL. It fine-tunes both ways:
  on an allowed site you can block individual sources, and on a blocked site you
  can allow individual sources (inline scripts stay blocked). Fine-tune rules
  are scoped to the current page host by default; the Global checkbox applies a
  rule to all sites.

## Icons

Two icons show the state of the current site:

- **Toolbar icon** — hazard when JavaScript is blocked here, OK when allowed.
  Clicking it toggles the site on/off the list.
- **Address-bar icon** — the same hazard/OK state, one per tab. Clicking it
  opens the inspect popup with the requests recorded for that tab, where you
  can fine-tune individual sources: block them on an allowed site or allow them
  on a blocked site.

## Options

- **List type** — `whitelist` (default) or `blacklist`.
- **Auto reload tab after toggle** — reload the active tab after a change
  (on by default).
- **Domains table** — search, add with wildcard yes/no, toggle wildcard, remove,
  delete all.
- **Import / Export** — the whole stored list as JSON.
- **Fine-blocked sources** — URLs blocked from the inspect popup, with Scope
  (`global` or host); remove one to unblock it.
- **Fine-allowed sources** — URLs allowed from the inspect popup on an otherwise
  blocked site, with Scope; remove one to stop allowing it.

Settings are stored with `browser.storage.local`.

## Permissions

`storage`, `<all_urls>`, `webRequest`, `webRequestBlocking`, `tabs`,
`downloads`, `contextMenus`, `clipboardWrite`.

## Structure

```
background.js        background script (request blocking, toggling, per-tab icons)
manifest.json        Manifest V2 definition
popup/               inspect popup (JS sources and frames, fine-block/fine-allow)
data/options/        options page (list management, import/export)
data/icons/          hazard icons; allowed state under n/ (i/ is unused legacy)
dist/                signed XPI as shipped on AMO (not the source of truth)
```

Source files live at the repo root in unpacked form; there is no build step.
`dist/whitelist_javascript-1.8.5resigned1.xpi` is the signed package and is a
zip archive.

## Install (development)

1. Open `about:debugging#/runtime/this-firefox`.
2. Choose **Load Temporary Add-on…** and pick `manifest.json` from this repo.

Permanent installation uses the signed build from AMO.

## License

GPL-3.0-only. See [LICENSE](LICENSE).
