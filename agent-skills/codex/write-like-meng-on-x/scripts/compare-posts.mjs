#!/usr/bin/env node
// Join a single public-count snapshot to the authored ledger. Never pool snapshots.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const reference = name => new URL("../references/" + name, import.meta.url);
const read = path => readFileSync(path, "utf8").trim().split(/\r?\n/);
const ledger = read(reference("tweet-corpus.jsonl")).map(line => JSON.parse(line));
const posts = new Map(ledger.map(post => [post.id, post]));
const snapshot = process.argv[2] ? resolve(process.argv[2]) : reference("x-2026-12-16-high.csv");
const metric = process.argv[3] ?? "views";
if (!["views", "reposts", "bookmarks", "per1000", "likes", "replies"].includes(metric)) {
  throw new Error("Use a CSV path followed by views, reposts, bookmarks, per1000, likes or replies.");
}
const [header, ...lines] = read(snapshot);
if (header !== "id,replies,reposts,likes,bookmarks,views" || !lines.length) {
  throw new Error("Expected id,replies,reposts,likes,bookmarks,views and at least one post");
}

const seen = new Set();
const rows = lines.map((line, index) => {
  const [id, ...values] = line.split(",");
  const post = posts.get(id);
  if (!post || post.format === "reply" || seen.has(id)) {
    throw new Error("Unknown, reply or duplicate post ID on line " + (index + 2));
  }
  seen.add(id);
  if (values.length !== 5 || values.some(n => !/^\d+$/.test(n) || !Number.isSafeInteger(Number(n)))) {
    throw new Error("Use exact nonnegative counts for " + id);
  }
  const [replies, reposts, likes, bookmarks, views] = values.map(Number);
  if (!views) throw new Error("Cannot measure a rate with zero views for " + id);
  return { id, format: post.format, views, bookmarks, per1000: bookmarks * 1000 / views,
    likes, reposts, replies, opening: post.text.split("\n")[0].replace(/\s+/g, " ").slice(0, 120) };
});

function median(list) {
  const sorted = [...list].sort((a, b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
}

console.log(String(snapshot));
for (const format of ["all", "original", "quote"]) {
  const group = rows.filter(r => format === "all" || r.format === format);
  if (!group.length) continue;
  const views = median(group.map(r => r.views));
  const rate = median(group.map(r => r.per1000)).toFixed(1);
  console.log(format, group.length, "posts | median views", views, "| median bookmarks per 1,000 views", rate);
}
console.log("Ranked by", metric, "· per1000 = bookmarks per 1,000 views");
console.table(rows.sort((a, b) => b[metric] - a[metric])
  .map(r => ({ ...r, per1000: r.per1000.toFixed(1) })));
