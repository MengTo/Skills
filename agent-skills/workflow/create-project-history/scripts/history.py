#!/usr/bin/env python3
"""Format a reviewed local manifest. No network, chat discovery, or model calls."""
import argparse
import hashlib
import html
import json
import os
import re
import stat
import tempfile
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote, urlsplit

BEGIN = "<!-- project-history:start -->"
END = "<!-- project-history:end -->"
SEAL = re.compile(r"<!-- project-history:sha256 ([a-f0-9]{64}) -->\n?$")
KINDS = {"Prompt", "Correction", "Decision", "Goal", "Attachment", "Model prompt"}
RISK = re.compile(
    r"(?i)(?:\bbearer\s+\S+|(?:api[_ -]?key|password|access[_-]?token|secret)\s*[:=]\s*\S+"
    r"|-----BEGIN [\w ]*PRIVATE KEY|(?:/Users/|/home/|[A-Z]:[\\/]Users[\\/])\S+"
    r"|(?:https?://)\S*[?&](?:signature|sig|key|token|x-amz-[a-z-]+|access_token)=)"
)


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def clean(value, field="text", multiline=False):
    require(isinstance(value, str) and value.strip(), "Missing " + field)
    require(not RISK.search(value), "Review possible sensitive material in " + field)
    require(not any(ord(c) < 32 and c not in "\n\t" for c in value), "Control character in " + field)
    require(multiline or "\n" not in value, "Expected a single line for " + field)
    table = {ord(c): "&#" + str(ord(c)) + ";" for c in "\\[]()*_#|\x60!~$"}
    # Escape list markers too, so a recovered prompt cannot create headings or embeds.
    return "\n".join(re.sub(r"^([+\->=])", lambda m: "&#%d;" % ord(m[1]),
                            html.escape(line, quote=False).translate(table))
                     for line in value.split("\n"))


def link(pair):
    require(isinstance(pair, list) and len(pair) == 2, "Expected [label, URL]")
    label, url = pair
    require(isinstance(url, str) and url, "Missing source URL")
    raw = unquote(url)
    require(not re.search(r'[\s()<>"\\\x00-\x1f]', url), "Encode unsafe URL characters")
    require(not RISK.search(raw) and not re.search(r"[\r\n\\]", raw), "Review source for private data")
    parts = urlsplit(raw)
    if parts.scheme:
        require(parts.scheme == "https" and parts.hostname and parts.username is None,
                "Use a public HTTPS URL without credentials")
    else:
        require(not raw.startswith("/") and not parts.netloc and ".." not in parts.path.split("/"),
                "Use a file within this project")
    return "[" + clean(label, "link label") + "](" + url + ")"


def sources(obj):
    rows = obj.get("sources", [])
    require(isinstance(rows, list), "Expected a list of sources")
    return " · ".join(link(pair) for pair in rows)


def stamp(obj):
    value = obj["time"]
    if value is None:
        return None, "Undated", ""
    require(isinstance(value, str), "Use an ISO timestamp or null")
    instant = datetime.fromisoformat(value.replace("Z", "+00:00"))
    require(instant.tzinfo is not None, "Missing timezone")
    return instant, instant.date().isoformat(), instant.strftime("%H:%M:%S %z")


def render(data):
    require(isinstance(data, dict), "Expected one manifest object")
    events, sections = data["events"], data["sections"]
    require(isinstance(events, list) and isinstance(sections, list), "Expected events and sections")
    title = clean(data["project"], "project")
    out = ["# " + title + " · Project history", clean(data["coverage"], "coverage")]
    if events:
        out.append(f"[Prompt history](#prompt-history) · {len(events)} records")
    for group in sections:
        out.append("## " + clean(group["title"], "section title"))
        table = ["| Name | Status | Detail and sources |", "|---|---|---|"]
        require(isinstance(group["items"], list) and group["items"], "Empty section")
        for row in group["items"]:
            detail, refs = clean(row["detail"], "detail"), sources(row)
            if refs:
                detail += " · " + refs
            table.append("| " + clean(row["name"], "item name") + " | " +
                         clean(row["status"], "status") + " | " + detail + " |")
        out.append("\n".join(table))
    out.append("## Prompt history")
    if not events:
        out.append("No user prompts were available in the reviewed sources.")
    seen, prev, day = set(), None, None
    for event in events:
        key, kind = event["id"], event["kind"]
        require(isinstance(key, str) and re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,63}", key),
                "Invalid event ID")
        require(key.lower() not in seen, "Repeated ID " + key)
        seen.add(key.lower())
        require(kind in KINDS, "Unknown event type at " + key)
        moment, date, clock = stamp(event)
        if moment:
            require(not prev or moment >= prev, "Records out of order at " + key)
            prev = moment
        if date != day:
            out.append("### " + date)
            day = date
        out.append("<!-- event " + key + " -->\n**" + key + " · " + kind +
                   (" · " + clock if clock else "") + "**")
        if event.get("text"):
            out.append("\n".join("> " + ln for ln in clean(event["text"], key, True).split("\n")))
        else:
            require(kind == "Attachment" and event.get("attachment"), "Missing text at " + key)
        for field, label in (("attachment", "Attachment"), ("note", "Context")):
            if field in event:
                out.append("**" + label + "** · " + clean(event[field], key))
        if event.get("sources"):
            out.append(sources(event))
    return "\n\n".join(out).strip() + "\n"


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def merge(previous, body):
    block = BEGIN + "\n" + body + "<!-- project-history:sha256 " + digest(body) + " -->\n" + END
    if not previous.strip():
        return block + "\n"
    require(previous.count(BEGIN) == previous.count(END) == 1,
            "Existing history is hand-written or has ambiguous markers. Review a separate draft.")
    before, rest = previous.split(BEGIN)
    require(END in rest and rest.startswith("\n"), "Malformed history markers")
    region, after = rest[1:].split(END)
    match = SEAL.search(region)
    require(match and digest(region[:match.start()]) == match[1],
            "The generated section has manual edits. Reconcile a separate draft.")
    pattern = r"(?m)^<!-- event ([A-Za-z0-9_-]+) -->$"
    old = re.findall(pattern, region)
    new = re.findall(pattern, body)
    old_ids = set(old)
    require([i for i in new if i in old_ids] == old,
            "An earlier event was removed or reordered. Review a separate draft.")
    return before + block + after


def save(path, data, check=False):
    require(path.suffix.lower() == ".md" and not path.is_symlink(), "Select a regular Markdown file")
    require(not path.exists() or path.is_file(), "Expected a regular file")
    prior = path.read_bytes() if path.exists() else None
    text = merge(prior.decode("utf-8") if prior else "", render(data)).encode("utf-8")
    if prior == text:
        return "Up to date"
    require(not check, "The Markdown does not match the reviewed manifest.")
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
            tmp = Path(stream.name)
            stream.write(text)
        if prior is not None:
            tmp.chmod(stat.S_IMODE(path.stat().st_mode) & 0o777)
            require(path.read_bytes() == prior, "File changed during review")
            os.replace(tmp, path)
        else:
            os.link(tmp, path)
    finally:
        if tmp and tmp.exists():
            tmp.unlink()
    return "Wrote " + str(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("manifest", type=Path)
    target = ap.add_mutually_exclusive_group(required=True)
    target.add_argument("--output", type=Path)
    target.add_argument("--check", type=Path)
    args = ap.parse_args()
    try:
        data = json.loads(args.manifest.read_text(encoding="utf-8-sig"))
        print(save(args.output or args.check, data, bool(args.check)))
    except (ValueError, KeyError, TypeError, OSError) as err:
        ap.error(str(err))


if __name__ == "__main__":
    main()
