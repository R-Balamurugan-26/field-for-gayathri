# A Field for Gayathri

A 3D flower field to walk, run, sing and dance in, with snowy mountains, a road, a cycle to ride and a fluffy talking puppy. Made with three.js. Press Night and the garden from [flowers-gayu](https://r-balamurugan-26.github.io/flowers-gayu/) opens around her.

**Live page:** https://r-balamurugan-26.github.io/field-for-gayathri/

## Change it

- **Words:** the first lines of `play.js`, and of `night.js` for the night garden.
- **The puppy's words:** the first lines of `pup.js`, in English and Tanglish. Each line is also recorded in `pup-voice.mp3`, so a changed line needs a new recording.
- **More songs for everyone:** put the file here and add a line to `SHARED` at the top of `songs.js`. Songs she adds on the page stay in her own browser.
- **Song:** replace `song.mp3`. `voice.json` holds the singer's voice level for the current song, which moves her lips.

- **The message at the lake:** the `LETTER` lines near the top of `play.js`. They appear in light over the water when she sits on the bench.
- **How her pallu, hair, earrings and hem move:** `cloth.js`; `drag` is how much the air holds them, `keep` how firmly they hold their shape.
- **The royal bird and its letters to Ammu:** the `LETTERS` list at the top of `dove.js`: what is written, the question, the answers she can tap and what comes back. `FIRST` and `GAP` say when it comes. Her answers stay on her screen and are not sent to anyone.
- **The hidden palace and the statue:** `palace.js`; what is carved on the statue is `CARVED` at its top. The clues are `hunt`, `warm`, `gate` and `statue` in `WORDS` at the top of `play.js`. Where it stands is `KING` in `world.js`.
- **The ten places in the temple:** the `PLACES` list at the top of `palace.js`: name, what is said, and where. The words at the end are `explore`, `feast` and `feast2` in `play.js`.
- **The coffee shop with then muttai and ellu urundai, the village house with the kolam, the wish tree (Kanavu maram), the lamps on the pond:** `places.js`; the name on the board is `SIGN` at its top, and what is said there is in `WORDS` and `TOLD` in `play.js`.
- **Their arms, wrists and fingers (joints, limits and grips):** `hands.js`.
- **How they drink, eat, draw, ring, float a lamp and pass the time sitting:** `acts.js`; the length of each scene is in `ACTS` at its top.
- **The twirl:** `twirl.js`: how many turns, how the saree opens, and the five camera shots.
- **Her emotions:** the `MOODS` list at the top of `moods.js`: name on the button, how long it lasts, and what her face does.
- **Rain, rainbow, egrets, sunflowers, lavender, tulips:** `extras.js`.
- **The great birds, the flock, the mist on the mountains and the bow at the waterfall:** `sky.js`; `BIRDS` at its top says where each circles, how big it is and its colours.
- **The Thar's number plate:** `name: 'GAYU'` in `play.js`. The inside of the car, as she sees it, is `cabin.js`.
- The `.bin` files are the 3D shapes and movements, packed small. They are not meant to be edited by hand.

## Credits

- `thaniyana-neram.mp3` ("Thaniyana Neram") and `vellichudare.mp3` ("Vellichudare") are from the film Irandu Vaanam, music by Dhibu Ninan Thomas, used with permission as stated by the site owner. They are not free to reuse.
- `song.mp3` is "Aasamalli" by Saurav Srisan and Tanisha Gnanavel, used under a licence held by the site owner. It is not free to reuse.
- The dance steps are recorded human movement from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu).
- The puppy's voice is computer made, with the Kokoro voice for English and the Piper "meera" voice for Tamil, then raised to sound small.
- Font: Baloo Thambi 2 by Ek Type, SIL Open Font License.

`garden.js` is the garden across the road from the house and the paddy field behind it. What grows there is kept in the browser of each phone and compared when both are in the field.

`moments.js` is what the two of them can do together when both are in the field: hi-five, kal kaagidham kathiri, raattinam, poo mazhai, coffee cheers, sharing a then muttai, pinky promise and a photo. One asks, the other one can say yes or "Not now". The words are in `TWO` at its top; both phones must have the same version.
