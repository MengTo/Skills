# Driving Tripo Studio from a browser pane

Found on real runs (27 and 29 Nov 2026) in the Claude desktop app's built-in browser, with the account holder signed in to their own Pro account. Never sign in for the user; if Studio shows a sign-in page, ask them to sign in in the pane.

- **Uploading a picture without a file-upload tool.** Studio takes a file input. Fetch the image inside the page (a signed link that allows any origin, e.g. a Fil output link, or a `data:` URL), make a `File`, put it in the `input[type=file]` with a `DataTransfer`, and dispatch `change`. For the multi-view tab, each slot (Front, Left, Right, Back) has its own input.
- **Prices show on the Generate button** before you click it. Read them there; the button starts the run at once.
- **The viewer can't be panned from the pane** (shift-drag rotates). To see detail, copy a region of the WebGL canvas right after a tiny wheel event into a full-window `<img>`, screenshot, remove it.
- **A double-click selects the model and shows a move gizmo.** Don't drag it.
- **Shared accounts:** other sessions may spend on the same account. Read Usage History (click the credit count) for your own lines instead of the balance.
- **Downloads:** an FBX arrives in ~/Downloads as `tripo_convert_<id>.zip` (FBX + one colour PNG). A GLB once arrived as a hidden temp file `.<id>.com.anthropic.claudefordesktop.<x>` that was complete (the glTF header's length equalled the file size) and had to be copied out under a real name.
- **History** (clock icon) restores an earlier version for 7 days.
- **Smart Mesh's export** has a colour texture only (metallic 0, roughness 0.9, no normal map) and is 1 unit tall.
- **8K texture** needs a higher plan (an upgrade dialog opens; close it).
