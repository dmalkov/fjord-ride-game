# Building the rider

These scripts turn the MakeHuman base body and clothes into the rider the game
loads: `assets/rider.json` (mesh), `assets/rider.webp` (colours),
`assets/rider_n.webp` (cloth folds) and `src/rest.js` (joints).

They are working scripts with fixed paths, not a polished tool. They expect:

- the scripts themselves in `/tmp/rb`
- the data files of the npm package `ara3d-data@1.4.0`, unpacked in
  `/tmp/npm/ara3d-data-1.4.0`, with `/tmp/rb/a` linked to its `package/assets`
- the MakeHuman source, unpacked in `/tmp/mha/mh/makehuman-master`
- Python with numpy, scipy, Pillow and bpy (Blender as a module)

Then, in `/tmp/rb`:

```sh
python3 atlas.py            # paint the texture
python3 bake.py             # shape, dress and seat him
python3 export.py <repo>    # write the game files
```

What to change where: body and face in `man.py`, clothes, hair length and
riding position in `bake.py`, colours and shoes in `atlas.py`. The handlebar
grips in `src/rider.js` must match `GC` and `GA` in `bake.py`.

The body, clothes, hair and skin come from MakeHuman and are CC0 (public
domain). The shoe colours are painted here; only the shoe's shape is
MakeHuman's.
