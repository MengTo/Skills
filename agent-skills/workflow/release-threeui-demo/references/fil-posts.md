# Fil social post

## Attach the original master

Resolve the user's canvas in Fil, then read it. Look for the release's existing social-post node before creating one. For a new draft use `add_node` with `kind: "code"`, `format: "post"` and `draft: true`. Use `write_file` to set the post content.

Call `upload_file` on that canvas. For a large MP4, follow the direct-storage flow Fil returns. Request the upload ticket with the encoded filename, PUT the original bytes with the ticket's content type, then POST the finish URL. Keep signed URLs out of the skill, caption and handoff. Retain the final asset ID. Check the reported filename, format, duration and byte count against the master receipt. If an upload or finalization response is lost, check the Fil library before repeating the upload. For a same-name candidate, compare SHA-256 by streaming its original bytes when necessary.

## Write platform variants in place

Read the post immediately before editing. Fil can store newer user copy in `variants.x.posts` even when the top-level `posts` array contains an older caption. Make the smallest edit to the requested platforms. Preserve the author's latest wording, media trims and other platform settings. For a new release, use the X caption as the base and set each platform explicitly. Use one entry in each platform's `posts` array so readers get every link in the caption.

Here is the object shape for a **new** node. The variables stand for the actual release values. Serialize the object to JSON for `write_file`.

```js
const item = (text) => ({
  id: slug,
  text,
  media: [{ type: "video", src: "facet:asset/" + assetId, alt: videoDescription }]
});
const draft = {
  title: projectName,
  platform: "x",
  posts: [item(xCaption)],
  variants: {
    x: { posts: [item(xCaption)] },
    threads: { posts: [item(threadsCaption)] },
    linkedin: { posts: [item(linkedInCaption)] }
  }
};
```

Use full HTTPS URLs as plain text. When a demo link is requested, point it at the interactive HTML. For an open-source skill release, link each skill to its own public GitHub folder. Verify the published SKILL.md against the release copy. If full URLs exceed the platform limit, use short, descriptive individual ZIP downloads from the same GitHub release. Download and inspect each ZIP before using its link. Before saving the X version, use Fil's platform counter, which accounts for X's link shortening. When space is tight, shorten labels and keep a single concrete interaction. For Threads, measure the final caption with all URLs included. Keep the requested links and trim the copy to fit. For LinkedIn, explain a design or engineering choice that the video actually shows, then name the resources readers can use.

For example, a LinkedIn caption about Studio Glass could open with “I used GPT 6.2 Astra to recreate a designer's desk in Three.js. Pull the blinds and the shadows on the desk move with them.” Follow with how the blinds shape the light shafts, then give the live preview and labeled skill URLs. Replace the model and mechanism with evidence from the current project.

## Verify the saved post

Read the node again. Check the active platform overrides, single-post counts, exact demo URL, skill URL sets and matching `facet:asset/` ID on all three. Preview each platform in Fil when available. Confirm the MP4 plays through its intended end and the links are in the captions. If a second thread item was used in a previous draft, move its requested links into the main caption before removing that item. Preserve unrelated authored replies unless the user asks for a single-post conversion.

Return Fil's actual viewer URL. A saved draft has no public X status URL. For an authorized publish, use the status URL Fil or X returns. If publishing times out, check whether the post already exists before sending it again.

## Schedule one post across platforms

1. Read the current post variants and list existing Fil automations. Reuse the shared post node and its existing media. For a consolidation, read each old draft and preserve the latest copy and attachment for its platform.
2. Write one item in each requested platform variant. Keep the top-level item in sync with the selected platform. Read the node back and verify each caption, link, and video.
3. Convert the requested local date and time using the user's time zone. Schedule one delivery per platform and account, pointing all deliveries at that same node ID. Reschedule an existing delivery in place when it already targets the shared node.
4. When replacing separate drafts, pause their old deliveries first. Verify the new ones before removing your superseded deliveries and drafts. If a call times out, read the queue before retrying.
5. Return the shared post viewer link, local time and destination accounts. Confirm that the queue has exactly one enabled delivery per requested account and none at the superseded time.
