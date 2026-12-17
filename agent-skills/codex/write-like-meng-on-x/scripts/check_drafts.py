#!/usr/bin/env python3
"""Run installed Unslop checks and require a separate No AI Slop editorial review."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
UNSLOP_FILES = ("SKILL.md", "references/core-contract.md", "references/commands/mimic.md",
                "references/commands/rewrite.md", "references/mimic.md", "references/rubric.md",
                "presets/crisp-human.md")


def skill(name):
    override = os.getenv(name.upper().replace("-", "_") + "_DIR")
    roots = [Path(override).expanduser()] if override else [
        base / name for base in (ROOT.parent, Path.home()/".codex/skills", Path.home()/".agents/skills")
    ]
    for path in roots:
        if (path / "SKILL.md").is_file():
            return path.resolve()
    raise ValueError(f"Missing {name}/SKILL.md. See references/draft-checks.md for setup.")


def read(path):
    text = path.read_text(encoding="utf-8")
    if not text.strip():
        raise ValueError(f"Empty file: {path}")
    return text


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def run(name, *args, build=False):
    proc = subprocess.run([sys.executable, "-B", U/"scripts"/(name + ".py"), *args],
                          cwd=U, capture_output=True, text=True, encoding="utf-8")
    # A scanner may exit 1 with findings. Still run the remaining checks.
    if proc.returncode not in ((0,) if build else (0, 1)):
        raise ValueError(f"{name} failed: {proc.stderr or proc.stdout}")
    if build:
        return
    data = json.loads(proc.stdout)
    if data.get("error") or data.get("non_english"):
        raise ValueError(f"{name} declined the input: {data}")
    return data


def prepare(work, mode, samples):
    if any(work.iterdir()):
        raise ValueError("Use a new empty private directory.")
    voice = work / "voice"
    if mode == "x":
        if samples:
            raise ValueError("X uses the verified author corpus.")
        samples = work / "samples"
        samples.mkdir()
        for line in read(ROOT/"references/tweet-corpus.jsonl").splitlines():
            post = json.loads(line)
            if post["format"] in ("original", "quote"):
                if post["url"] != "https://x.com/MengTo/status/" + post["id"] or not post["id"].isdigit():
                    raise ValueError("Unexpected author or ID in corpus")
                (samples / (post["id"] + ".txt")).write_text(post["text"], encoding="utf-8")
    if samples:
        samples = samples.resolve()
        voice.mkdir()
        run("voice_profile", samples, "-o", voice/"profile.json", build=True)
        run("voice_card", "--profile", voice/"profile.json", "--samples", samples,
            "--out", voice, "--name", "Meng", "--provenance", build=True)
    else:
        voice = Path.home()/".unslop/voice/meng-narration"
        if not (voice/"profile.json").is_file():
            raise ValueError("No narration voice profile. Prepare with --samples pointing to "
                             "approved spoken examples. See references/draft-checks.md.")
    read(voice/"card.md")
    meta = json.loads(read(voice/"profile.json"))["metadata"]
    print(f"Read {voice}/card.md and its matching situation sheet. Profile: {meta}")
    save(work/"setup.json", {"voice": str(voice), "samples": str(samples) if samples else None,
                             "genre": "social" if mode == "x" else "prose"})


def scan_text(path, genre):
    return {
        "phrases": run("banned_phrase_scan", path),
        "structure": run("structure_scan", "--genre", genre, path),
        "silhouette": run("silhouette_scan", "--genre", genre, path),
        "readability": run("readability_metrics", path),
    }


def structure_advice(draft, genre):
    # Use Unslop's local directive builder only. Its live CLI calls a separate generator.
    sys.path.insert(0, str(U/"evals"))
    import run_structure_climb as climb
    return climb.build_directives(draft, climb.scan_draft(draft, genre), genre)


def evaluate(source, draft, setup, strict):
    genre = setup["genre"]
    original = scan_text(source, genre)
    final = scan_text(draft, genre)
    constraints = run("extract_constraints", source)
    preserved = run("validate_preservation", *(["--strict"] if strict else []), source, draft)
    changes = run("diff_check", source, draft)
    voice = run("voice_score", "--profile", Path(setup["voice"])/"profile.json",
                "--impostors", U/"evals/fixtures/voice/impostors", "--seed", "7",
                *(["--samples", setup["samples"]] if setup["samples"] else []), draft)
    blocked = []
    if not preserved["passed"] or (strict and preserved["warnings"]):
        blocked.append("preservation")
    if setup["samples"] and voice["copy_gate"]["violation"]:
        blocked.append("sample copying")
    for hit in final["phrases"]["violations"]:
        if hit["severity"] == "hard" or hit["category"] == "anti_slop_register":
            blocked.append("phrase: " + hit["phrase"])
    if any("staccato" in flag.lower() for flag in final["readability"]["flags"]):
        blocked.append("staccato")
    prior = original["structure"]["flagged"]
    structure = final["structure"]["flagged"]
    new_structure = set(structure) - set(prior)
    for metric in sorted(new_structure):
        if metric != "sentence_burstiness" or len(structure) > 1:
            blocked.append("new structure issue: " + metric)
    shape = final["silhouette"]
    hard = any(item["severity"] != "soft" for item in shape["flags"])
    if (shape["penalty"] or 0) >= 1 and (hard or set(structure) - {"sentence_burstiness"}):
        blocked.append("silhouette")
    # Literal examples and proper names require contextual review by the editor.
    terms = re.search(r"^Banned outright: (.+)$", read(N/"SKILL.md"), re.M)
    if not terms:
        raise ValueError("No AI Slop word list missing or changed")
    text = read(draft)
    advice = structure_advice(text, genre) if structure or (shape["penalty"] or 0) >= 1 else []
    matches = [word for word in terms[1].rstrip(".").split(", ")
               if re.search(r"(?<!\w)" + re.escape(word) + r"(?!\w)", text, re.I)]
    # Keep source quotations intact. A reviewer checks attribution in context.
    reaction = re.compile(r"\bI\s+(?:(?:really|absolutely|just)\s+)*love\b", re.I)
    if reaction.search(text):
        matches.append("I love")
        original_text = read(source)
        prose = re.sub(r'“[^”]+”|"[^"]+"',
                       lambda m: " " if m[0] in original_text else m[0], text)
        if reaction.search(prose):
            blocked.append("Meng’s voice: replace “I love” with the action or detail")
    return dict(original=original, final=final, constraints=constraints, preservation=preserved,
                changes=changes, voice=voice, review_words=matches, structure_advice=advice,
                blockers=blocked)


def questions():
    checks = {}
    for line in read(N/"eval.md").splitlines():
        if line.startswith("## "):
            section = line[3:]
            checks[section] = []
        elif re.match(r"^\d+\. ", line):
            checks[section].append(line)
    rubric = re.findall(r"^## \d+\. (.+?) \(1-5\)", read(U/"references/rubric.md"), re.M)
    required = {"Editing principles": 10, "Words to cut": 1, "Patterns to cut": 8, "Final read": 6}
    if any(len(checks.get(k, [])) < n for k, n in required.items()) or len(rubric) != 8:
        raise ValueError("Unexpected checklist or rubric. Inspect the installed versions.")
    checks["Meng’s voice"] = [
        "Does Meng’s own wording avoid ‘I love’ and equivalent praise? Check quoted text against its source.",
        "For a tool demo, does the opening show a surprising thing someone can do, with evidence for it?",
        "For comparisons or costs, are the inputs, units, settings and sources clear enough to support the claim?",
    ]
    return checks, rubric


def files(work):
    pairs = {}
    for original in sorted(work.glob("*.source.txt")):
        name = original.name[:-len(".source.txt")]
        draft = work / (name + ".draft.txt")
        if not name or original.samefile(draft):
            raise ValueError("Keep the original and draft as separate files.")
        read(original)
        read(draft)
        pairs[name] = (original, draft)
    if not pairs or len(pairs) != len(list(work.glob("*.draft.txt"))):
        raise ValueError("Supply one NAME.source.txt and NAME.draft.txt per candidate.")
    return pairs


def digest(paths):
    return {str(path): hashlib.sha256(path.read_bytes()).hexdigest() for path in paths}


def process(work, action, strict):
    checks, rubric = questions()
    setup = json.loads(read(work/"setup.json"))
    pairs = files(work)
    paths = [Path(__file__).resolve(), work/"setup.json", *[U/p for p in UNSLOP_FILES], N/"SKILL.md", N/"eval.md",
             Path(setup["voice"])/"profile.json", *[p for pair in pairs.values() for p in pair]]
    state = digest(paths)
    report = work/"report.json"
    review = work/"review.json"
    if action == "scan":
        review.unlink(missing_ok=True)
        baseline = work/"sources.json"
        sources = digest([source for source, _ in pairs.values()])
        if baseline.exists() and sources != json.loads(read(baseline)):
            raise ValueError("Originals changed. Restore the sources or prepare a new batch.")
        if not baseline.exists():
            save(baseline, sources)
        results = {name: evaluate(*pair, setup, strict) for name, pair in pairs.items()}
        if state != digest(paths):
            raise ValueError("Input changed during scan. Run both checks again.")
        save(report, dict(inputs=state, strict=strict, questions=checks, results=results))
        blank = {"context": "", "rubric": dict.fromkeys(rubric),
                 "answers": {k: [""] * len(v) for k, v in checks.items()}}
        save(review, {"report": digest([report]), "drafts": dict.fromkeys(pairs, blank)})
        for name, result in results.items():
            print(name, "blockers:", result["blockers"], "review words:", result["review_words"],
                  "low-confidence voice:", result["voice"]["low_confidence"])
        print("Review report.json and complete review.json. Scanning alone never clears a draft.")
        return 1 if any(r["blockers"] for r in results.values()) else 0

    data = json.loads(read(report))
    decisions = json.loads(read(review))
    if (data["inputs"] != state or decisions["report"] != digest([report])
            or set(data["results"]) != set(pairs) or set(decisions["drafts"]) != set(pairs)):
        raise ValueError("Files changed. Re-scan and review the current versions.")
    for name, decision in decisions["drafts"].items():
        result = data["results"][name]
        if result["blockers"]:
            raise ValueError(f"{name}: resolve {result['blockers']} and re-scan")
        if decision["context"] != "pass":
            raise ValueError(f"{name}: Unslop contextual review incomplete or failed")
        scores = decision["rubric"]
        if (set(scores) != set(rubric) or any(type(n) is not int or not 1 <= n <= 5 for n in scores.values())
                or sum(scores.values()) < 32):
            raise ValueError(f"{name}: incomplete or failing Unslop rubric")
        for section, items in checks.items():
            answers = decision["answers"].get(section, [])
            if len(answers) != len(items):
                raise ValueError(f"{name}: incomplete {section}")
            for q, answer in zip(items, answers):
                if answer == "n/a" and ("For detect requests" in q or "What changed" in q
                                       or (section == "Meng’s voice" and q.startswith("For "))):
                    continue
                if answer != "pass":
                    raise ValueError(f"{name}: No AI Slop review missing or failed: {section} {q}")
    print(f"Verified scans and editorial reviews for {len(pairs)} draft(s).")
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    for action in ("prepare", "scan", "verify"):
        cmd = actions.add_parser(action)
        cmd.add_argument("work", type=Path)
        if action == "prepare":
            cmd.add_argument("--format", choices=("x", "narration"), required=True)
            cmd.add_argument("--samples", type=Path)
        if action == "scan":
            cmd.add_argument("--strict", action="store_true", help="Also block preservation warnings")
    args = parser.parse_args()
    global U, N
    U, N = skill("unslop"), skill("no-ai-slop")
    work = args.work.resolve()
    if args.action == "prepare":
        for path in [U/p for p in UNSLOP_FILES] + [N/"SKILL.md"]:
            read(path)
        questions()
        print(f"Unslop: {U}\nNo AI Slop: {N}")
        return prepare(work, args.format, args.samples)
    return process(work, args.action, getattr(args, "strict", False))


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, TypeError) as exc:
        sys.exit(f"Review stopped: {exc}")
