# XR Maths, Visualized

The maths behind AR and VR, in ten short chapters. Each has a picture, a real use and a few lines of code you can copy.

![Ten chapters, from axes to steady hands](docs/how.jpg)

**[Open the interactive page](https://chhavi-gg.github.io/xr-math-visualized/)** to move the numbers yourself.

![Two interactive diagrams: a pointer reaching the floor, and a field of view](docs/preview.jpg)

| Before you start | |
| --- | --- |
| **Who it's for** | People building in 3D who get stuck when something points the wrong way |
| **Know first** | School maths and a little JavaScript |
| **Why it matters** | Most "why is it upside down?" problems in 3D come from ten ideas |
| **At the end** | You know which idea to reach for, and have the few lines of code for it |
| **Time and cost** | 20 minutes a chapter, free |

You need school maths and a little JavaScript. The code is in [`src/xrmath.js`](src/xrmath.js): about 60 lines, no dependencies. Every worked example below is checked by a test.

## Chapters

1. [Axes and units](#1-axes-and-units)
2. [Vectors: where is it, how far?](#2-vectors-where-is-it-how-far)
3. [Dot product: am I looking at it?](#3-dot-product-am-i-looking-at-it)
4. [Cross product: which way is right?](#4-cross-product-which-way-is-right)
5. [Quaternions: turning without surprises](#5-quaternions-turning-without-surprises)
6. [Parents and children: holding things](#6-parents-and-children-holding-things)
7. [Rays: pointing and teleporting](#7-rays-pointing-and-teleporting)
8. [Field of view and text size](#8-field-of-view-and-text-size)
9. [Two eyes](#9-two-eyes)
10. [Smoothing shaky hands](#10-smoothing-shaky-hands)

---

## 1. Axes and units

![X points right, Y points up, Z points towards you](docs/01-axes.svg)

A position is three numbers: right, up, and towards you. "Forward" is therefore **−Z**, which surprises everyone once.

**Why it matters in XR:** in a flat game, units can mean anything. In a headset, 1 unit is a real metre. A chair made 80 units tall will be taller than a tower.

**Common mistake:** moving a model between engines and finding it sideways, mirrored or 100 times too big. Check the axes and the unit first.

## 2. Vectors: where is it, how far?

![Subtracting the head position from the object position gives an arrow between them](docs/02-vectors.svg)

Subtract two positions and you get an arrow from one to the other. Its length is the distance.

```js
const arrow = sub(object, head);       // (0, 0.8, -3)
const metres = length(arrow);          // 3.10
const direction = normalize(arrow);    // the same arrow, made exactly 1 long
```

**Used for:** opening a door when someone comes close, finding the nearest object to grab, and fading sound with distance.

## 3. Dot product: am I looking at it?

![Dot product is 1 ahead, 0.5 at 60 degrees, 0 beside and minus 1 behind](docs/03-dot.svg)

Multiply two directions together with `dot` and you get one number that says how well they agree.

```js
const look = rotate(headRotation, [0, 0, -1]);
const toObject = normalize(sub(object, head));
if (dot(look, toObject) > 0.97) highlight();   // within about 14 degrees
```

**Common mistake:** forgetting to normalize. The dot product only equals the cosine when both arrows are 1 long.

## 4. Cross product: which way is right?

`cross(a, b)` returns a direction at a right angle to both. Forward crossed with up gives right:

```js
const right = normalize(cross(look, [0, 1, 0]));
const menu = add(head, add(scale(look, 1.2), scale(right, 0.4)));  // ahead, a little to the right
```

The order matters. `cross(up, look)` points left.

**Common mistake:** when someone looks straight up, `look` and `up` line up and the result is zero. Keep the last good value in that case.

## 5. Quaternions: turning without surprises

![A box turned 40 degrees around the vertical axis, with the four quaternion numbers](docs/04-quaternion.svg)

A quaternion says: *turn this much, around this axis.*

Why not three angles? With three angles, some positions make two of them do the same job, and a direction of movement disappears. This is called gimbal lock. It shows up when someone looks straight up or down, which people in headsets do constantly.

```js
const quarterLeft = fromAxisAngle([0, 1, 0], Math.PI / 2);
rotate(quarterLeft, [0, 0, -1]);           // [-1, 0, 0]: now facing left
const both = multiply(yaw, pitch);         // pitch first, then yaw
const halfway = slerp(from, to, 0.5);      // a steady turn between two rotations
```

**Worth knowing:** `q` and `−q` are the same turn. `slerp` must check for this, or an object will sometimes spin the long way round.

## 6. Parents and children: holding things

![World, rig, hand and cup, each placed relative to the one before](docs/05-parents.svg)

A cup in your hand stores its place *relative to the hand*. Move the hand and the cup follows for free.

Picking up means changing the cup's parent without moving it in the world:

```js
cup.local = toLocal(hand, cup.world);      // pick up
cup.world = toWorld(hand, cup.local);      // every frame while held
```

In three.js, `hand.attach(cup)` does this. `hand.add(cup)` does not, and the cup jumps.

**This also explains teleporting.** You can't move the camera in VR, because the headset sets it. You move the *rig* that carries it.

## 7. Rays: pointing and teleporting

![A ray leaves the hand at 25 degrees down and meets the floor 2.57 metres away](docs/06-ray.svg)

A ray is a starting point and a direction. To find where it meets the floor, ask how far along it the height becomes zero.

```js
const spot = rayToFloor(handPosition, handDirection);
if (spot) showMarker(spot);                // null when pointing level or up
```

**Notice:** at a shallow angle, one degree of hand shake moves the target a long way. This is why most apps teleport along a falling arc instead of a straight line.

## 8. Field of view and text size

![A 50 degree view sees 1.87 metres at a distance of 2 metres; a 100 degree view sees 4.77 metres](docs/07-fov.svg)

```js
visibleWidth(fov, metres);                 // how much fits in view
sizeForAngle(1 * Math.PI / 180, 2);        // 0.035: 1 degree at 2 m is 35 mm tall
```

The same triangle solves text. Choose the *angle* a letter should fill, then work out its height from the distance. A sign that is fine at 1 m must be four times taller at 4 m.

## 9. Two eyes

![Eyes turn in 7.2 degrees for an object at half a metre and 1.8 degrees at 2 metres](docs/08-stereo.svg)

Each eye sees a slightly different picture, and the difference tells you how near things are. Up close your eyes turn inwards a lot. Beyond a few metres they barely turn.

There is a catch. In most headsets your eyes *turn* for the near object but must *focus* on a screen that appears a metre or two away. The two disagree, and that is tiring. Keep things people read or watch for long at a comfortable distance.

```js
eyeTurn(0.5) * 180 / Math.PI;              // 7.2 degrees
```

## 10. Smoothing shaky hands

![Strong smoothing removes shake but reaches the new position late](docs/09-smoothing.svg)

Tracking is never perfectly still. Smoothing hides shake but adds delay, and there is no setting that avoids both.

```js
x = x + (target - x) * 0.1;                // wrong: faster on a 120 Hz headset than at 72 Hz
x = damp(x, target, 10, secondsSinceLastFrame);   // right: the same everywhere
```

**A good trick:** smooth strongly when the hand is nearly still, and hardly at all when it moves fast. Never smooth the head camera. Delay there makes people ill.

---

## Run it yourself

```
npx serve .          # then open the address it prints
node --test          # 12 tests, no packages to install
```

## Practice

1. Make an object glow when the user looks within 10 degrees of it. (Chapters 2, 3)
2. Keep a menu 1.2 m ahead, but let it follow lazily. (Chapters 4, 10)
3. Give a teleport ray a maximum distance of 6 m. (Chapter 7)
4. Work out how tall a letter must be to fill 0.8 degrees at 3 m. *Answer: 42 mm.*

## Where this is used at work

Game, AR and robotics developers use these ideas every week. You need to know what each one is for, not how to prove it.

## Next step

Use the ideas in [WebXR Lessons](https://github.com/chhavi-gg/webxr-lessons), or see where maths fits in [the AR/VR path](https://github.com/chhavi-gg/xr-developer-roadmap).

## Learn more

- [Visualizing quaternions](https://eater.net/quaternions), an interactive explanation
- [Linear algebra by 3Blue1Brown](https://www.3blue1brown.com/topics/linear-algebra)
- [WebGL Fundamentals](https://webglfundamentals.org) for how the graphics chip uses all this
- [LearnOpenGL](https://learnopengl.com) for cameras and lighting in depth

## Licence

MIT. See [LICENSE](LICENSE).
