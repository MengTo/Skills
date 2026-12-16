# One decision across a chapter

This is original practice copy for the [Woodland Chapter Cameras demo](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/woodland-chapter-cameras/demo). It illustrates the [webinar guide](youtube-voice.md). The proposed prompt is an example. Keep it separate from authored examples.

## Before writing

In the Alder demo, Clearing, Stream and Ridge move one Three.js camera in a single valley. Scrolling halfway down reaches the same camera position as Stream. The trees stay put. The camera moves up, forward and sideways, then settles. The hero and footer in the prompt are a suggested use for the demo. Check the build with motion enabled before using the take.

The question to carry through this chapter is how to tell if the camera movement works between two good views. Show Stream, go back to Clearing, then scroll to the same view. Keep the same page open throughout.

## Spoken take

You can actually get this entire animation without animating a single tree.

So I have three buttons here. Let me click on Stream. Okay, take a look at where the water is.

Now I'm going to go back to Clearing, and this time I'm just going to scroll.

Right about here. You see that? I'm halfway down the page, and I have the exact same view I had when I clicked on Stream.

This is all done in Three.js. I have one forest and I'm just moving the camera.

So let's say you want to do this for your landing page. You have a really nice image for the first section. And then, by the time you get to the footer, you want to see more of the valley.

How would you prompt that?

Well, I'd say something like, okay, keep the forest exactly the way it is. As I scroll down, move the camera forward along the stream. And then bring it up a little bit.

Now, let me go back here. This is the part I would spend a little bit more time on. I'm going to scroll really, really slowly.

Can I still see the water?

Because you can have a beautiful first screen, a beautiful last screen, and halfway through, you have a tree right in your face.

So if that happens, that's the screenshot I would give the agent. Can you move the camera a little bit to the side, just at this point? I want to keep the first view and the last one.

And then I'd go back and scroll through that same spot again.

## Check it against the screen

- Start at the top with motion enabled. Let the camera settle on Stream. Click Clearing, then scroll halfway and stop. The matching view is the first payoff. The next pass tests what happens along the way.
- The tree trunk is a possible problem. Claim it happened only if the recording shows it. Keep a proposed adjustment conditional until the viewer sees a result.
- If the cut jumps from the first view to the last, drop the midpoint comparison or request that shot. If the take runs long, shorten the setup first. Preserve the pause where the viewer looks for water.
- For an X post about this same clip, one observation about checking the middle of the scroll can stand alone. The spoken lesson needs the movement, the stop and the reason to inspect that frame.
